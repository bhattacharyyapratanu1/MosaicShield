import {
  AnalysisProfiler
} from "../src/analysisProfiler";

import {
  analyzeImageAdvanced,
  buildProtectiveRegions,
  OCRWorkerClient
} from "../src/index";

import type {
  ScanProfileName
} from "../src/index";

const imageInput =
  document.querySelector<HTMLInputElement>("#imageInput")!;

const captionInput =
  document.querySelector<HTMLTextAreaElement>("#captionInput")!;

const scanButton =
  document.querySelector<HTMLButtonElement>("#scanButton")!;

const cancelButton =
  document.querySelector<HTMLButtonElement>("#cancelButton")!;

const scanProfile =
  document.querySelector<HTMLSelectElement>("#scanProfile")!;

const scanProgress =
  document.querySelector<HTMLProgressElement>("#scanProgress")!;

const progressText =
  document.querySelector<HTMLParagraphElement>("#progressText")!;

const status =
  document.querySelector<HTMLParagraphElement>("#status")!;

const preview =
  document.querySelector<HTMLCanvasElement>("#preview")!;

const results =
  document.querySelector<HTMLPreElement>("#results")!;

const context = preview.getContext("2d")!;

const workerClient = new OCRWorkerClient();

let activeController: AbortController | null = null;

const faceConfig = {
  wasmPath: "/node_modules/@mediapipe/tasks-vision/wasm",
  modelPath: "/models/blaze_face_short_range.tflite"
};

const modelPath =
  "/node_modules/@gutenye/ocr-models/assets/";

const neuralConfig = {

  wasmPath: "/node_modules/onnxruntime-web/dist/",

  detectionPath:
    modelPath + "ch_PP-OCRv4_det_infer.onnx",

  recognitionPath:
    modelPath + "ch_PP-OCRv4_rec_infer.onnx",

  dictionaryPath:
    modelPath + "ppocr_keys_v1.txt"

};

function setBusy(busy: boolean): void {

  scanButton.disabled = busy;
  imageInput.disabled = busy;
  captionInput.disabled = busy;
  scanProfile.disabled = busy;
  cancelButton.disabled = !busy;

}

cancelButton.addEventListener("click", () => {

  activeController?.abort();

  cancelButton.disabled = true;

  status.textContent =
    "Cancellation requested...";

  progressText.textContent =
    "Waiting for the active analysis stage to stop.";

});

scanButton.addEventListener("click", async () => {

  if (activeController) return;

  const file = imageInput.files?.[0];

  if (!file) {

    status.textContent =
      "Please select an image first.";

    return;

  }

  const profile =
    scanProfile.value as ScanProfileName;

  const controller = new AbortController();

  activeController = controller;

  setBusy(true);

  scanProgress.removeAttribute("value");

  status.textContent =
    "Initializing MosaicVision...";

  progressText.textContent =
    "Preparing the original image.";

  results.textContent =
    "Analysis in progress...";

  context.clearRect(
    0, 0, preview.width, preview.height
  );

  let bitmap: ImageBitmap | undefined;

  try {

    if (file.size > 25 * 1024 * 1024) {

      throw new Error(
        "Image exceeds the 25 MB demo limit."
      );

    }

    bitmap = await createImageBitmap(file);

    if (
      bitmap.width > 8192 ||
      bitmap.height > 8192 ||
      bitmap.width * bitmap.height > 12000000
    ) {

      throw new Error(
        "Image exceeds the demo resolution limit."
      );

    }

    if (controller.signal.aborted) {

      throw new DOMException(
        "Analysis cancelled.",
        "AbortError"
      );

    }

    preview.width = bitmap.width;
    preview.height = bitmap.height;

    context.drawImage(bitmap, 0, 0);

    const pixels = context.getImageData(
      0,
      0,
      bitmap.width,
      bitmap.height
    ).data;

    status.textContent =
      "Running traditional privacy analysis...";

    progressText.textContent =
      "Analyzing text, faces, metadata, QR codes and barcodes.";

    const start = performance.now();

    const profiler = new AnalysisProfiler();

    const analysis = await analyzeImageAdvanced(

      {
        content_id: crypto.randomUUID(),

        image: file,

        dimensions: {
          width: bitmap.width,
          height: bitmap.height
        },

        pixels,

        caption: captionInput.value,

        faceDetection: {
          canvas: preview,
          config: faceConfig
        }
      },

      {
        client: workerClient,

        profiler,

        config: neuralConfig,

        canvas: preview,

        profile,

        signal: controller.signal,

        timeoutMs: 180000,

        onProgress: (
          completed,
          total,
          angleDegrees
        ) => {

          if (controller.signal.aborted) return;

          scanProgress.max = Math.max(1, total);

          scanProgress.value = completed;

          status.textContent =
            "Running advanced neural OCR...";

          progressText.textContent =
            `Neural OCR: ${completed}/${total} angles completed. ` +
            `Latest angle: ${angleDegrees} degrees.`;

        }
      }

    );

    if (controller.signal.aborted) {

      throw new DOMException(
        "Analysis cancelled.",
        "AbortError"
      );

    }

    const elapsed =
      performance.now() - start;

    const performanceReport =
      profiler.getReport();

    const rankedStages =
      [...performanceReport.stages].sort(
        (a, b) => b.duration_ms - a.duration_ms
      );

    const slowestStage =
      rankedStages[0];

    console.table(
      rankedStages.map(stage => ({
        stage: stage.stage,
        duration_ms: Math.round(
          stage.duration_ms
        ),
        duration_seconds: Number(
          (stage.duration_ms / 1000).toFixed(3)
        ),
        status: stage.status
      }))
    );

    const protectiveRegions = buildProtectiveRegions(analysis.findings);

    for (const finding of protectiveRegions) {

      const box = finding.bounding_box;

      if (!box) continue;

      const x = box.x * preview.width;
      const y = box.y * preview.height;

      const width =
        box.width * preview.width;

      const height =
        box.height * preview.height;

      context.strokeStyle =
        finding.category === "face"
          ? "#22c55e"
          : finding.category === "qr_code"
            ? "#a855f7"
            : finding.category === "barcode"
              ? "#f59e0b"
              : "#ef4444";

      context.fillStyle =
        context.strokeStyle;

      context.lineWidth =
        Math.max(2, preview.width / 350);

      context.strokeRect(
        x, y, width, height
      );

      const fontSize =
        Math.max(12, preview.width / 65);

      context.font =
        `${fontSize}px Arial`;

      const confidence =
        Math.round(finding.confidence * 100);

      const label =
        `${finding.category.replace(/_/g, " ")} ${confidence}%`;

      context.fillText(
        label,
        x,
        Math.max(fontSize, y - 5)
      );

    }

    const faceCount =
      analysis.findings.filter(
        finding => finding.category === "face"
      ).length;

    results.textContent = JSON.stringify(

      {
        scan_profile: profile,

        processing_time_ms:
          Math.round(elapsed),

        performance_report: {

          total_duration_ms:
            Math.round(
              performanceReport.total_duration_ms
            ),

          stages:
            rankedStages.map(stage => ({
              ...stage,
              duration_ms:
                Math.round(stage.duration_ms)
            })),

          slowest_stage:
            slowestStage?.stage ?? null,

          slowest_stage_duration_ms:
            slowestStage
              ? Math.round(slowestStage.duration_ms)
              : null

        },

        ...analysis,

        protective_region_count:
          protectiveRegions.length,

        protective_regions:
          protectiveRegions
      },

      null,
      2

    );

    scanProgress.max = 1;
    scanProgress.value = 1;

    progressText.textContent =
      `Processing finished using ${profile} mode. ` +
      `Status: ${analysis.status}.`;

    status.textContent =
      `Analysis ${analysis.status}. ` +
      `${analysis.findings.length} privacy finding(s). ` +
      `${protectiveRegions.length} protective region(s). ` +
      `${faceCount} face(s). ` +
      `${(elapsed / 1000).toFixed(2)} seconds.`;

    if (slowestStage) {

      status.textContent +=
        ` Slowest stage: ${slowestStage.stage.replace(/_/g, " ")} ` +
        `(${(slowestStage.duration_ms / 1000).toFixed(2)}s).`;

    }

    if (analysis.warnings.length > 0) {

      status.textContent +=
        ` ${analysis.warnings.length} warning(s).`;

    }

  } catch (error) {

    scanProgress.max = 1;
    scanProgress.value = 0;

    if (
      controller.signal.aborted ||
      (
        error instanceof Error &&
        error.name === "AbortError"
      )
    ) {

      status.textContent =
        "Image analysis cancelled.";

      progressText.textContent =
        "You can start another analysis.";

      results.textContent =
        "No completed analysis result.";

    } else {

      status.textContent =
        "Image analysis failed.";

      progressText.textContent =
        "Please select another supported image.";

      results.textContent =
        "Unable to complete image analysis. " +
        "Use a supported image under 25 MB and 12 megapixels.";

    }

  } finally {

    bitmap?.close();

    activeController = null;

    setBusy(false);

  }

});

window.addEventListener("pagehide", event => {

  if (!event.persisted) {

    activeController?.abort();

    workerClient.dispose();

  }

});
