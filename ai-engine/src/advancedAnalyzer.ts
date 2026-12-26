import {
  AnalysisProfiler
} from "./analysisProfiler";

import {
  analyzeImage
} from "./analyzer";

import {
  combineOCRFindings,
  consolidateOCRFindings
} from "./findingDeduplicator";

import type {
  OCRWorkerClient,
  OCRWorkerClientOptions
} from "./workers/ocrWorkerClient";

import type {
  NeuralOCRConfig
} from "./neuralOCR";

import type {
  PrivacyFinding
} from "./types";

export interface AdvancedImageAnalysisOptions {

  profiler?: AnalysisProfiler;

  client: OCRWorkerClient;

  config: NeuralOCRConfig;

  canvas: HTMLCanvasElement;

  profile?: OCRWorkerClientOptions["profile"];

  signal?: AbortSignal;

  timeoutMs?: number;

  onProgress?: OCRWorkerClientOptions["onProgress"];

}

function checkCancellation(
  signal?: AbortSignal
): void {

  if (signal?.aborted) {

    throw new DOMException(
      "Image analysis cancelled.",
      "AbortError"
    );

  }

}

export async function analyzeImageAdvanced(

  input: Parameters<typeof analyzeImage>[0],

  options: AdvancedImageAnalysisOptions

): Promise<Awaited<ReturnType<typeof analyzeImage>>> {

  checkCancellation(options.signal);

  const profiler =
    options.profiler ?? new AnalysisProfiler();

  const baseResult = await analyzeImage(

    {

      ...input,

      traditionalOCR: {

        canvas: options.canvas,

        profile: options.profile ?? "smart"

      }

    },

    profiler

  );

  checkCancellation(options.signal);

  const warnings = [...baseResult.warnings];

  let neuralFindings: PrivacyFinding[] = [];

  let neuralSucceeded = false;

  let neuralIncomplete = false;

  try {

    if (
      options.canvas.width !== input.dimensions.width ||
      options.canvas.height !== input.dimensions.height
    ) {

      throw new Error(
        "Advanced OCR image dimensions do not match."
      );

    }

    const bitmap = await createImageBitmap(
      options.canvas
    );

    const neuralResult = await profiler.measureAsync(

      "neural_ocr",

      () => options.client.scan(

        bitmap,

        options.config,

        {
          profile: options.profile ?? "smart",
          signal: options.signal,
          timeoutMs: options.timeoutMs,
          onProgress: options.onProgress
        }

      )

    );

    checkCancellation(options.signal);

    if (neuralResult.status === "cancelled") {

      throw new DOMException(
        "Image analysis cancelled.",
        "AbortError"
      );

    }

    warnings.push(...neuralResult.warnings);

    neuralSucceeded =
      neuralResult.status === "success" ||
      neuralResult.status === "partial";

    neuralIncomplete =
      neuralResult.status !== "success";

    if (neuralSucceeded) {

      if (Array.isArray(neuralResult.privacyFindings)) {

        neuralFindings =
          neuralResult.privacyFindings.map(finding => ({

            ...finding,

            content_id: input.content_id,

            bounding_box: finding.bounding_box
              ? { ...finding.bounding_box }
              : null,

            recommended_actions: [
              ...finding.recommended_actions
            ]

          }));

      } else {

        neuralIncomplete = true;

        warnings.push(
          "Advanced OCR privacy findings were unavailable."
        );

      }

    } else {

      warnings.push(
        "Advanced neural OCR could not be completed."
      );

    }

  } catch (error) {

    if (
      options.signal?.aborted ||
      (
        error instanceof Error &&
        error.name === "AbortError"
      )
    ) {

      throw new DOMException(
        "Image analysis cancelled.",
        "AbortError"
      );

    }

    neuralIncomplete = true;

    warnings.push(
      "Advanced neural OCR analysis failed. " +
      "Available traditional privacy findings were preserved."
    );

  }

  checkCancellation(options.signal);

  const findings = profiler.measure(

    "finding_consolidation",

    () => consolidateOCRFindings(
      combineOCRFindings(
        baseResult.findings,
        neuralFindings
      )
    )

  );

  const status =
    baseResult.status === "error" && !neuralSucceeded
      ? "error"
      : baseResult.status !== "success" ||
        neuralIncomplete ||
        warnings.length > 0
          ? "partial"
          : "success";

  return {

    ...baseResult,

    status,

    findings,

    warnings: [...new Set(warnings)]

  };

}
