import { createOCRCanvas } from "./canvasEnvironment";

import type { OCRCanvas } from "./canvasEnvironment";

import {
  createRotationGeometry
} from "./rotationGeometry";

import type {
  RotationGeometry
} from "./rotationGeometry";

import {
  calculateScanDimensions
} from "./scanProfiles";

import type {
  ScanProfile
} from "./scanProfiles";

export interface RotatedImage {
  canvas: OCRCanvas;
  geometry: RotationGeometry;
}

export function createRotatedImage(
  source: OCRCanvas,
  angleDegrees: number,
  profile?: ScanProfile
): RotatedImage {

  const geometry = createRotationGeometry(
    source.width,
    source.height,
    angleDegrees
  );

  const dimensions = profile
    ? calculateScanDimensions(
        geometry.rotatedWidth,
        geometry.rotatedHeight,
        profile
      )
    : {
        width: geometry.rotatedWidth,
        height: geometry.rotatedHeight
      };

  const canvas = createOCRCanvas(dimensions.width, dimensions.height);

  try {

    canvas.width = dimensions.width;
    canvas.height = dimensions.height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error(
        "Could not initialize rotation canvas."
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

    context.save();

    try {

      const scaleX =
        canvas.width / geometry.rotatedWidth;

      const scaleY =
        canvas.height / geometry.rotatedHeight;

      if (scaleX !== 1 || scaleY !== 1) {
        context.scale(scaleX, scaleY);
      }

      context.translate(
        geometry.rotatedWidth / 2,
        geometry.rotatedHeight / 2
      );

      context.rotate(
        angleDegrees * Math.PI / 180
      );

      context.drawImage(
        source,
        -source.width / 2,
        -source.height / 2
      );

    } finally {

      context.restore();

    }

    return {
      canvas,
      geometry
    };

  } catch (error) {

    canvas.width = 0;
    canvas.height = 0;

    throw error;

  }

}
