// MosaicShield - MosaicVision
// Unified local image privacy analysis

import {
  extractImageText
} from "./ocr";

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
  mapSensitiveRegions
} from "./regionMapper";

import type {
  PrivacyFinding
} from "./types";

export interface ImageAnalysisInput {
  content_id: string;
  image: OCRImage;
  dimensions: ImageDimensions;
  caption?: string;
}

export interface ImageAnalysisOutput {
  content_id: string;
  status: "success" | "partial" | "error";
  findings: PrivacyFinding[];
  warnings: string[];
}

export async function analyzeImage(
  input: ImageAnalysisInput
): Promise<ImageAnalysisOutput> {

  const findings: PrivacyFinding[] = [];
  const warnings: string[] = [];

  let successfulStages = 0;

  // Stage 1: OCR and sensitive region detection

  try {

    const ocr = await extractImageText(
      input.image,
      input.dimensions
    );

    findings.push(
      ...mapSensitiveRegions(
        ocr,
        input.content_id
      )
    );

    successfulStages++;

  } catch {

    warnings.push(
      "Image text analysis could not be completed."
    );

  }

  // Stage 2: Image metadata analysis

  try {

    if (
      input.image instanceof Blob ||
      input.image instanceof Uint8Array
    ) {

      const metadata = await extractImageMetadata(
        input.image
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
        ...detectSensitiveInformation(
          input.caption,
          input.content_id,
          "caption"
        )
      );

      successfulStages++;

    } catch {

      warnings.push(
        "Caption analysis could not be completed."
      );

    }

  }

  // Stage 4: Final analysis status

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
