// MosaicShield - MosaicVision
// Local OCR with normalized word-level bounding boxes
// Instrumented worker lifecycle and recognition

import { createWorker } from "tesseract.js";

import type {
  AnalysisProfiler
} from "./analysisProfiler";

import type {
  OCRResult,
  OCRWord,
  BoundingBox
} from "./types";

export type OCRImage =
  | File
  | Blob
  | HTMLCanvasElement
  | Buffer;

export interface ImageDimensions {
  width: number;
  height: number;
}

function normalizeConfidence(value: number): number {

  return Number.isFinite(value)
    ? Math.max(0, Math.min(1, value / 100))
    : 0;

}

function normalizeBoundingBox(
  box: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  },
  dimensions: ImageDimensions
): BoundingBox | null {

  const { width, height } = dimensions;

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return null;
  }

  if (
    ![box.x0, box.y0, box.x1, box.y1]
      .every(Number.isFinite)
  ) {
    return null;
  }

  const clamp = (value: number) =>
    Math.max(0, Math.min(1, value));

  const x = clamp(box.x0 / width);
  const y = clamp(box.y0 / height);

  const right = clamp(box.x1 / width);
  const bottom = clamp(box.y1 / height);

  if (right <= x || bottom <= y) {
    return null;
  }

  return {
    x,
    y,
    width: right - x,
    height: bottom - y
  };

}

export async function extractImageText(
  image: OCRImage,
  dimensions?: ImageDimensions,
  profiler?: AnalysisProfiler
): Promise<OCRResult> {

  const initializeWorker = () =>
    createWorker("eng");

  const worker = profiler
    ? await profiler.measureAsync(
        "ocr_worker_initialization",
        initializeWorker
      )
    : await initializeWorker();

  try {

    const recognize = () =>
      worker.recognize(
        image,
        { rotateAuto: false },
        {
          text: true,
          blocks: true
        }
      );

    const result = profiler
      ? await profiler.measureAsync(
          "ocr_recognition",
          recognize
        )
      : await recognize();

    const normalizeResult = (): OCRResult => {

      const words: OCRWord[] = [];

      if (dimensions) {

        for (const block of result.data.blocks ?? []) {

          for (const paragraph of block.paragraphs) {

            for (const line of paragraph.lines) {

              for (const word of line.words) {

                const text = word.text.trim();

                if (!text) {
                  continue;
                }

                const boundingBox = normalizeBoundingBox(
                  word.bbox,
                  dimensions
                );

                if (!boundingBox) {
                  continue;
                }

                words.push({
                  text,
                  confidence: normalizeConfidence(
                    word.confidence
                  ),
                  bounding_box: boundingBox
                });

              }

            }

          }

        }

      }

      return {
        text: result.data.text.trim(),
        confidence: normalizeConfidence(
          result.data.confidence
        ),
        words
      };

    };

    return profiler
      ? profiler.measure(
          "ocr_result_normalization",
          normalizeResult
        )
      : normalizeResult();

  } finally {

    const cleanupWorker = () =>
      worker.terminate();

    if (profiler) {

      await profiler.measureAsync(
        "ocr_worker_cleanup",
        cleanupWorker
      );

    } else {

      await cleanupWorker();

    }

  }

}
