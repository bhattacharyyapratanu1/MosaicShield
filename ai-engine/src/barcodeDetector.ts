import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource
} from "@zxing/library";

import type { PrivacyFinding } from "./types";
import { localizeBarcode } from "./barcodeLocalizer";

export function detectBarcode(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  contentId: string
): PrivacyFinding[] {

  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    pixels.length !== width * height * 4
  ) {
    throw new Error("Invalid image pixel data.");
  }

  const luminance = new Uint8ClampedArray(
    width * height
  );

  for (let i = 0; i < luminance.length; i++) {

    const offset = i * 4;

    luminance[i] = Math.round(
      (pixels[offset] ?? 0) * 0.299 +
      (pixels[offset + 1] ?? 0) * 0.587 +
      (pixels[offset + 2] ?? 0) * 0.114
    );

  }

  const source = new RGBLuminanceSource(
    luminance,
    width,
    height
  );

  const bitmap = new BinaryBitmap(
    new HybridBinarizer(source)
  );

  const hints = new Map();

  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.CODE_128,
    BarcodeFormat.CODE_39,
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.ITF,
    BarcodeFormat.DATA_MATRIX,
    BarcodeFormat.PDF_417
  ]);

  hints.set(DecodeHintType.TRY_HARDER, true);

  const reader = new MultiFormatReader();

  reader.setHints(hints);

  try {

    const result = reader.decode(bitmap, hints);

    const format =
      BarcodeFormat[result.getBarcodeFormat()];

    return [{
      finding_id: crypto.randomUUID(),
      content_id: contentId,
      category: "barcode",
      display_value: "[Barcode content hidden]",
      confidence: 0.85,
      severity: "moderate",
      source: "computer_vision",
      bounding_box: localizeBarcode(
        result.getResultPoints(),
        result.getBarcodeFormat(),
        width,
        height
      ),
      explanation:
        `A ${format} barcode was detected. ` +
        "It may contain identifiers or tracking information.",
      recommended_actions: [
        "review_manually"
      ]
    }];

  } catch (error) {

    if (
      error instanceof Error &&
      error.name === "NotFoundException"
    ) {
      return [];
    }

    throw error;

  } finally {

    reader.reset();

  }

}

