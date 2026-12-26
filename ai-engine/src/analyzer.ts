import {
  AnalysisProfiler
} from "./analysisProfiler";

import type {
  FaceDetectorConfig
} from "./faceDetector";

// MosaicShield - MosaicVision
// Unified local image privacy analysis

import {
  extractImageText
} from "./ocr";

import {
  extractAdaptiveOCR
} from "./adaptiveOCR";

import type {
  ScanProfileName
} from "./scanProfiles";

import type {
  OCRImage,
  ImageDimensions
} from "./ocr";

import {
  extractImageMetadata
} from "./metadata";

import {
  detectSensitiveInformation
} from "./detector";

import {
  mapSensitiveRegions,
  mapSurroundingsRegions
} from "./regionMapper";

import {
  detectSensitiveSurroundings
} from "./surroundingsDetector";

import {
  detectQRCode
} from "./qrDetector";

import {
  detectBarcode
} from "./barcodeDetector";

import type {
  PrivacyFinding
} from "./types";

export interface ImageAnalysisInput {
  content_id: string;
  image: OCRImage;
  dimensions: ImageDimensions;
  caption?: string;
  metadataMode?: "original_image" | "video_frame";
  traditionalOCR?: {
    canvas: HTMLCanvasElement;
    profile?: ScanProfileName;
  };
  pixels?: Uint8ClampedArray;
  faceDetection?: {
    canvas: HTMLCanvasElement;
    config: FaceDetectorConfig;
  };
}

export interface ImageAnalysisOutput {
  content_id: string;
  status: "success" | "partial" | "error";
  findings: PrivacyFinding[];
  warnings: string[];
}

export async function analyzeImage(
  input: ImageAnalysisInput,
  profiler: AnalysisProfiler = new AnalysisProfiler()
): Promise<ImageAnalysisOutput> {

  const findings: PrivacyFinding[] = [];
  const warnings: string[] = [];

  let successfulStages = 0;

  // Stage 1: OCR and sensitive region detection

  try {

    const ocr = await profiler.measureAsync(

      "traditional_ocr",

      async () => {

        if (input.traditionalOCR !== undefined) {

          const { canvas, profile } =
            input.traditionalOCR;

          if (
            canvas.width !== input.dimensions.width ||
            canvas.height !== input.dimensions.height
          ) {

            throw new Error(
              "Traditional OCR canvas dimensions do not match."
            );

          }

          const adaptive = await extractAdaptiveOCR({

            canvas,

            profile,

            profiler

          });

          warnings.push(...adaptive.warnings);

          return adaptive.result;

        }

        return extractImageText(

          input.image,

          input.dimensions,

          profiler

        );

      }

    );

    findings.push(
      ...profiler.measure(
        "sensitive_text_mapping",
        () => mapSensitiveRegions(
          ocr,
          input.content_id,
            {
              aspectRatio:
                input.dimensions.width /
                input.dimensions.height
            }
        )
      )
    );

    try {

      findings.push(
        ...profiler.measure(
          "surroundings_mapping",
          () => mapSurroundingsRegions(
            ocr,
            input.content_id,
            {
              aspectRatio:
                input.dimensions.width /
                input.dimensions.height
            }
          )
        )
      );

    } catch {

      warnings.push(
        "Image surroundings analysis could not be completed."
      );

    }

    successfulStages++;

  } catch {

    warnings.push(
      "Image text analysis could not be completed."
    );

  }

  // Stage 2: Image metadata analysis

  try {

    if (input.metadataMode === "video_frame") {

      // Original video metadata is handled separately.

    } else if (
      input.image instanceof Blob ||
      input.image instanceof Uint8Array
    ) {

      const metadata = await profiler.measureAsync(
          "metadata",
          () => extractImageMetadata(
            input.image as Blob | Uint8Array
          )
        );

      if (metadata.status === "error") {

        warnings.push(
          "Image metadata could not be analyzed."
        );

      } else {

        successfulStages++;

        if (metadata.has_gps) {

          findings.push({
            finding_id: crypto.randomUUID(),
            content_id: input.content_id,
            category: "gps_metadata",
            display_value: "[Hidden GPS coordinates]",
            confidence: 1,
            severity: "critical",
            source: "metadata",
            bounding_box: null,
            explanation:
              "Embedded GPS metadata may reveal where the photograph was captured.",
            recommended_actions: [
              "remove_metadata",
              "review_manually"
            ]
          });

        }

      }

    } else {

      warnings.push(
        "Original image metadata is unavailable for this input."
      );

    }

  } catch {

    warnings.push(
      "Image metadata analysis failed."
    );

  }

  // Stage 3: Caption privacy analysis

  if (input.caption?.trim()) {

    try {

      findings.push(
        ...profiler.measure(
          "caption",
          () => detectSensitiveInformation(
            input.caption!,
            input.content_id,
            "caption"
          )
        )
      );

      try {

        findings.push(
          ...profiler.measure(
            "caption",
            () => detectSensitiveSurroundings(
              input.caption!,
              input.content_id,
              "caption"
            )
          )
        );

      } catch {

        warnings.push(
          "Caption surroundings analysis could not be completed."
        );

      }

      successfulStages++;

    } catch {

      warnings.push(
        "Caption analysis could not be completed."
      );

    }

  }

  // Stage 4: Local QR code detection

  if (input.pixels !== undefined) {

    try {

      findings.push(
        ...profiler.measure(
          "qr_detection",
          () => detectQRCode(
            input.pixels!,
            input.dimensions.width,
            input.dimensions.height,
            input.content_id
          )
        )
      );

      successfulStages++;

    } catch {

      warnings.push(
        "QR code analysis could not be completed."
      );

    }

  }

  // Stage 5: Local barcode detection

  if (input.pixels !== undefined) {

    try {

      findings.push(
        ...profiler.measure(
          "barcode_detection",
          () => detectBarcode(
            input.pixels!,
            input.dimensions.width,
            input.dimensions.height,
            input.content_id
          )
        )
      );

      successfulStages++;

    } catch {

      warnings.push(
        "Barcode analysis could not be completed."
      );

    }

  }

  // Stage 6: Local multi-scale face detection

  if (input.faceDetection !== undefined) {

    try {

      const { canvas, config } = input.faceDetection;

      if (
        canvas.width !== input.dimensions.width ||
        canvas.height !== input.dimensions.height
      ) {
        throw new Error(
          "Face detection canvas dimensions do not match."
        );
      }

      const { detectFacesMultiScale } = await import(
        "./multiScaleFaceDetector"
      );

      const faceFindings = await profiler.measureAsync(
        "face_detection",
        () => detectFacesMultiScale(
          canvas,
          input.content_id,
          config
        )
      );

      findings.push(...faceFindings);

      successfulStages++;

    } catch {

      warnings.push(
        "Face privacy analysis could not be completed."
      );

    }

  }

  // Stage 7: Final analysis status

  const status =
    successfulStages === 0
      ? "error"
      : warnings.length > 0
        ? "partial"
        : "success";

  return {
    content_id: input.content_id,
    status,
    findings,
    warnings
  };

}
