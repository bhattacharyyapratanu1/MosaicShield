// MosaicShield - MosaicVision
// Profile-based traditional OCR resolution optimization

import {
  extractImageText
} from "./ocr";

import {
  prepareScanImage,
  releaseScanImage
} from "./scanImage";

import {
  getScanProfile
} from "./scanProfiles";

import type {
  ScanProfileName
} from "./scanProfiles";

import type {
  AnalysisProfiler
} from "./analysisProfiler";

import type {
  OCRResult
} from "./types";

export interface AdaptiveOCROptions {

  canvas: HTMLCanvasElement;

  profile?: ScanProfileName;

  profiler?: AnalysisProfiler;

}

export interface AdaptiveOCRResult {

  result: OCRResult;

  profile: ScanProfileName;

  originalWidth: number;

  originalHeight: number;

  scanWidth: number;

  scanHeight: number;

  resized: boolean;

  warnings: string[];

}

export async function extractAdaptiveOCR(

  options: AdaptiveOCROptions

): Promise<AdaptiveOCRResult> {

  const profile = getScanProfile(
    options.profile
  );

  const prepared = prepareScanImage(
    options.canvas,
    profile
  );

  try {

    if (
      typeof HTMLCanvasElement === "undefined" ||
      !(prepared.canvas instanceof HTMLCanvasElement)
    ) {

      throw new Error(
        "Traditional OCR requires a browser canvas."
      );

    }

    const result = await extractImageText(

      prepared.canvas,

      {
        width: prepared.dimensions.width,
        height: prepared.dimensions.height
      },

      options.profiler

    );

    const warnings: string[] = [];

    if (prepared.dimensions.resized) {

      warnings.push(
        "Image resolution was reduced for traditional OCR. " +
        "Small or distant text may be missed."
      );

    }

    return {

      result,

      profile: profile.name,

      originalWidth: prepared.originalWidth,

      originalHeight: prepared.originalHeight,

      scanWidth: prepared.dimensions.width,

      scanHeight: prepared.dimensions.height,

      resized: prepared.dimensions.resized,

      warnings

    };

  } finally {

    releaseScanImage(prepared);

  }

}
