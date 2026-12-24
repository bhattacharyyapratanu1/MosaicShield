import {
  restoreTextComponents
} from "./componentGeometry";

import type { OCRCanvas } from "./canvasEnvironment";

import {
  restoreTextPolygon,
  polygonToBoundingBox
} from "./polygonGeometry";

import type {
  TextPolygon
} from "./polygonGeometry";


import type {
  ScanProfile
} from "./scanProfiles";

import {
  extractNeuralText
} from "./neuralOCR";

import type {
  NeuralOCRConfig
} from "./neuralOCR";

import {
  createRotatedImage
} from "./rotatedImage";

import {
  restoreRotatedBox
} from "./rotationGeometry";

import type {
  SpatialTextRegion
} from "./spatialText";

export const DEFAULT_OCR_ANGLES = [
  0, -30, 30, -90, 90, 180
] as const;

export interface MultiAngleOCROptions {
  angles?: readonly number[];
  profile?: ScanProfile;
  signal?: AbortSignal;
  onProgress?: (
    completed: number,
    total: number,
    angle: number
  ) => void;
}

export interface MultiAngleTextRegion
  extends SpatialTextRegion {
  angleDegrees: number;
}

export interface MultiAngleOCRResult {
  status: "success" | "partial" | "error" | "cancelled";
  regions: MultiAngleTextRegion[];
  attemptedAngles: number[];
  successfulAngles: number[];
  failedAngles: number[];
  warnings: string[];
  processingTimeMs: number;
}

export async function extractMultiAngleText(
  source: OCRCanvas,
  config: NeuralOCRConfig,
  options: MultiAngleOCROptions = {}
): Promise<MultiAngleOCRResult> {

  const start = performance.now();

  if (
    !Number.isInteger(source.width) ||
    !Number.isInteger(source.height) ||
    source.width <= 0 ||
    source.height <= 0
  ) {
    throw new Error("Invalid source image dimensions.");
  }

  const requestedAngles =
    options.angles ?? DEFAULT_OCR_ANGLES;

  if (
    requestedAngles.length === 0 ||
    requestedAngles.length > 6 ||
    requestedAngles.some(
      angle => !Number.isFinite(angle)
    )
  ) {
    throw new Error("Invalid OCR scanning angles.");
  }

  const angles = [
    ...new Set(
      requestedAngles.map(
        angle => ((angle % 360) + 360) % 360
      ).map(
        angle => angle > 180 ? angle - 360 : angle
      )
    )
  ];

  const regions: MultiAngleTextRegion[] = [];

  const attemptedAngles: number[] = [];
  const successfulAngles: number[] = [];
  const failedAngles: number[] = [];

  const warnings: string[] = [];

  for (const angle of angles) {

    if (attemptedAngles.length > 0) {

      await new Promise<void>(resolve => {

        setTimeout(resolve, 0);

      });

    }

    if (options.signal?.aborted) {
      break;
    }

    attemptedAngles.push(angle);

    let temporaryCanvas: OCRCanvas | null = null;


    try {

      if (angle === 0) {

        const result = await extractNeuralText(
          source,
          config
        );

        for (const region of result.regions) {

          regions.push({
            ...region,
            bounding_box: {
              ...region.bounding_box
            },
            angleDegrees: angle
          });

        }

      } else {

        const rotated = options.profile
          ? createRotatedImage(
              source,
              angle,
              options.profile
            )
          : createRotatedImage(
              source,
              angle
            );

        temporaryCanvas = rotated.canvas;

        const result = await extractNeuralText(
          rotated.canvas,
          config
        );

        for (const region of result.regions) {

          const restoredPolygons: TextPolygon[] = [];

          for (const polygon of region.polygons ?? []) {

            const restoredPolygon = restoreTextPolygon(
              polygon,
              rotated.geometry
            );

            if (restoredPolygon) {
              restoredPolygons.push(restoredPolygon);
            }

          }

          let restored = null;

          const completeGeometry =
            restoredPolygons.length > 0 &&
            restoredPolygons.length === region.polygons?.length;

          if (completeGeometry) {

            const boxes = restoredPolygons.map(
              polygon => polygonToBoundingBox(polygon)
            );

            if (boxes.every(box => box !== null)) {

              const validBoxes = boxes.filter(
                box => box !== null
              );

              const left = Math.min(
                ...validBoxes.map(box => box.x)
              );

              const top = Math.min(
                ...validBoxes.map(box => box.y)
              );

              const right = Math.max(
                ...validBoxes.map(
                  box => box.x + box.width
                )
              );

              const bottom = Math.max(
                ...validBoxes.map(
                  box => box.y + box.height
                )
              );

              restored = {
                x: left,
                y: top,
                width: right - left,
                height: bottom - top
              };

            }

          }

          const usePolygons = restored !== null;

          if (!restored) {

            restored = restoreRotatedBox(
              region.bounding_box,
              rotated.geometry
            );

          }

          if (!restored) {
            continue;
          }

          const {
            polygons: originalPolygons,
            components: originalComponents,
            ...regionWithoutPolygons
          } = region;

          const restoredComponents = originalComponents
            ? restoreTextComponents(
                originalComponents,
                rotated.geometry
              )
            : undefined;

          regions.push({
            ...regionWithoutPolygons,

            ...(restoredComponents
              ? { components: restoredComponents }
              : {}),
            bounding_box: restored,
            ...(usePolygons
              ? { polygons: restoredPolygons }
              : {}),
            angleDegrees: angle
          });

        }

      }

      successfulAngles.push(angle);

    } catch {

      failedAngles.push(angle);

      warnings.push(
        `Neural OCR scan failed at ${angle} degrees.`
      );

    } finally {


      if (temporaryCanvas) {
        temporaryCanvas.width = 0;
        temporaryCanvas.height = 0;
      }

    }

    options.onProgress?.(
      attemptedAngles.length,
      angles.length,
      angle
    );

  }

  let status: MultiAngleOCRResult["status"];

  if (options.signal?.aborted) {

    status = "cancelled";

    warnings.push("Multi-angle OCR scan was cancelled.");

  } else if (successfulAngles.length === 0) {

    status = "error";

  } else if (failedAngles.length > 0) {

    status = "partial";

  } else {

    status = "success";

  }

  return {
    status,
    regions,
    attemptedAngles,
    successfulAngles,
    failedAngles,
    warnings,
    processingTimeMs: performance.now() - start
  };

}
