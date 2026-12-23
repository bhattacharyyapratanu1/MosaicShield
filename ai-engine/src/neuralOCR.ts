import { isDocumentEnvironment } from "./canvasEnvironment";

import type { OCRCanvas } from "./canvasEnvironment";

import {
  reconstructSpatialText
} from "./spatialText";

import type {
  NeuralTextRegion,
  SpatialTextRegion
} from "./spatialText";

export interface NeuralOCRConfig {
  wasmPath: string;
  detectionPath: string;
  recognitionPath: string;
  dictionaryPath: string;
}

export interface NeuralOCRResult {
  regions: SpatialTextRegion[];
  rawRegionCount: number;
  skippedRegionCount: number;
  processingTimeMs: number;
}

type NeuralEngine = Awaited<
  ReturnType<
    typeof import("@gutenye/ocr-common").default.create
  >
>;

let enginePromise: Promise<NeuralEngine> | null = null;

let activeConfig: string | null = null;

let scanQueue: Promise<unknown> = Promise.resolve();

function localAssetPath(path: string): string {

  const url = new URL(path, globalThis.location.href);

  if (
    url.origin !== globalThis.location.origin ||
    !["http:", "https:"].includes(url.protocol)
  ) {
    throw new Error("OCR assets must use the local application origin.");
  }

  return url.href;

}

export async function initializeNeuralOCR(
  config: NeuralOCRConfig
): Promise<NeuralEngine> {

  const resolvedConfig = {
    wasmPath: localAssetPath(config.wasmPath),
    detectionPath: localAssetPath(config.detectionPath),
    recognitionPath: localAssetPath(config.recognitionPath),
    dictionaryPath: localAssetPath(config.dictionaryPath)
  };

  const configKey = JSON.stringify(resolvedConfig);

  if (enginePromise) {

    if (activeConfig !== configKey) {
      throw new Error("Neural OCR configuration cannot change after initialization.");
    }

    return enginePromise;

  }

  activeConfig = configKey;

  enginePromise = (async () => {

    const ort = await import("onnxruntime-web");

    ort.env.wasm.numThreads = 1;
    ort.env.wasm.proxy = isDocumentEnvironment();
    ort.env.wasm.wasmPaths = resolvedConfig.wasmPath;

    const { registerMosaicOCRBackend } =
      await import("./ocrBackend/registerBackend");

    await registerMosaicOCRBackend();

    const { default: Ocr } =
      await import("@gutenye/ocr-common");

    return Ocr.create({

      models: {
        detectionPath: resolvedConfig.detectionPath,
        recognitionPath: resolvedConfig.recognitionPath,
        dictionaryPath: resolvedConfig.dictionaryPath
      },

      onnxOptions: {
        executionProviders: ["wasm"]
      }

    });

  })().catch(error => {

    enginePromise = null;
    activeConfig = null;

    throw error;

  });

  return enginePromise;

}

async function scanCanvas(
  canvas: OCRCanvas,
  config: NeuralOCRConfig
): Promise<NeuralOCRResult> {

  const start = performance.now();

  if (
    !Number.isInteger(canvas.width) ||
    !Number.isInteger(canvas.height) ||
    canvas.width <= 0 ||
    canvas.height <= 0
  ) {
    throw new Error("Invalid neural OCR image dimensions.");
  }

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not access neural OCR image pixels.");
  }

  const pixels = context.getImageData(
    0,
    0,
    canvas.width,
    canvas.height
  );

  const engine = await initializeNeuralOCR(config);

  const output = await engine.detect({

    data: pixels.data,
    width: pixels.width,
    height: pixels.height

  });

  const width = output.resizedImageWidth;
  const height = output.resizedImageHeight;

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    !Array.isArray(output.texts)
  ) {
    throw new Error("Invalid neural OCR output.");
  }

  const rawRegions: NeuralTextRegion[] = [];

  for (const line of output.texts) {

    if (!line || !Array.isArray(line.box)) {
      continue;
    }

    rawRegions.push({
      text: line.text,
      mean: line.mean,
      box: line.box
    });

  }

  const regions = reconstructSpatialText(
    rawRegions,
    width,
    height
  );

  return {
    regions,
    rawRegionCount: output.texts.length,
    skippedRegionCount:
      output.texts.length - rawRegions.length,
    processingTimeMs: performance.now() - start
  };

}

export function extractNeuralText(
  canvas: OCRCanvas,
  config: NeuralOCRConfig
): Promise<NeuralOCRResult> {

  const task = scanQueue.then(
    () => scanCanvas(canvas, config)
  );

  scanQueue = task.catch(() => undefined);

  return task;

}
