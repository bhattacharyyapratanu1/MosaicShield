import { createOCRCanvas } from "./canvasEnvironment";

import type { OCRCanvas } from "./canvasEnvironment";

import {
  calculateScanDimensions
} from "./scanProfiles";

import type {
  ScanProfile,
  ScanDimensions
} from "./scanProfiles";

export interface PreparedScanImage {

  canvas: OCRCanvas;
  dimensions: ScanDimensions;
  originalWidth: number;
  originalHeight: number;
  ownsCanvas: boolean;

}

export function prepareScanImage(

  source: OCRCanvas,
  profile: ScanProfile

): PreparedScanImage {

  const dimensions = calculateScanDimensions(

    source.width,
    source.height,
    profile

  );

  if (!dimensions.resized) {

    return {

      canvas: source,
      dimensions,
      originalWidth: source.width,
      originalHeight: source.height,
      ownsCanvas: false

    };

  }

  const canvas = createOCRCanvas(dimensions.width, dimensions.height);

  canvas.width = dimensions.width;
  canvas.height = dimensions.height;

  try {

    const context = canvas.getContext("2d");

    if (!context) {

      throw new Error(
        "Could not initialize scan image canvas."
      );

    }

    context.fillStyle = "#ffffff";

    context.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    context.drawImage(

      source,
      0,
      0,
      canvas.width,
      canvas.height

    );

    return {

      canvas,
      dimensions,
      originalWidth: source.width,
      originalHeight: source.height,
      ownsCanvas: true

    };

  } catch (error) {

    canvas.width = 0;
    canvas.height = 0;

    throw error;

  }

}

export function releaseScanImage(

  image: PreparedScanImage

): void {

  if (image.ownsCanvas) {

    image.canvas.width = 0;
    image.canvas.height = 0;

  }

}
