import type { OCRCanvas } from "./canvasEnvironment";

import {
  getScanProfile
} from "./scanProfiles";

import type {
  ScanProfileName
} from "./scanProfiles";

import {
  prepareScanImage,
  releaseScanImage
} from "./scanImage";

import {
  extractMultiAngleText
} from "./multiAngleOCR";

import type {
  MultiAngleOCRResult,
  MultiAngleOCROptions
} from "./multiAngleOCR";

import {
  removeDuplicateTextRegions
} from "./textRegionDeduplicator";

import {
  mapNeuralRegions
} from "./neuralRegionMapper";

import type {
  PrivacyFinding
} from "./types";

import type {
  NeuralOCRConfig
} from "./neuralOCR";

export interface OptimizedOCROptions {

  profile?: ScanProfileName;
  signal?: AbortSignal;

  onProgress?: MultiAngleOCROptions["onProgress"];

}

export interface OptimizedOCRResult
  extends MultiAngleOCRResult {

  profile: ScanProfileName;

  originalWidth: number;
  originalHeight: number;

  scanWidth: number;
  scanHeight: number;

  resized: boolean;

  rawRegionCount: number;
  duplicatesRemoved: number;

  privacyFindings?: PrivacyFinding[];

}

export async function extractOptimizedText(

  source: OCRCanvas,
  config: NeuralOCRConfig,
  options: OptimizedOCROptions = {}

): Promise<OptimizedOCRResult> {

  const start = performance.now();

  const profile = getScanProfile(
    options.profile
  );

  const prepared = prepareScanImage(
    source,
    profile
  );

  try {

    const result = await extractMultiAngleText(

      prepared.canvas,
      config,

      {
        angles: profile.angles,
        profile,
        signal: options.signal,
        onProgress: options.onProgress
      }

    );

    const warnings = [...result.warnings];

    let privacyFindings:
      PrivacyFinding[] = [];

    let privacyMappingFailed = false;

    if (
      result.status === "success" ||
      result.status === "partial"
    ) {

      try {

        privacyFindings = mapNeuralRegions(
          result.regions,
          "neural-ocr-pending"
        );

      } catch {

        privacyMappingFailed = true;

        warnings.push(
          "Neural OCR privacy mapping could not be completed."
        );

      }

    }

    const regions = removeDuplicateTextRegions(
      result.regions
    );

    if (prepared.dimensions.resized) {

      warnings.push(

        "Image resolution was reduced for OCR. " +
        "Small or distant text may be missed."

      );

    }

    return {

      ...result,

      status: privacyMappingFailed &&
        result.status === "success"
          ? "partial"
          : result.status,

      regions,
      warnings,

      privacyFindings,

      profile: profile.name,

      originalWidth: prepared.originalWidth,
      originalHeight: prepared.originalHeight,

      scanWidth: prepared.dimensions.width,
      scanHeight: prepared.dimensions.height,

      resized: prepared.dimensions.resized,

      rawRegionCount: result.regions.length,

      duplicatesRemoved:
        result.regions.length - regions.length,

      processingTimeMs:
        performance.now() - start

    };

  } finally {

    releaseScanImage(prepared);

  }

}
