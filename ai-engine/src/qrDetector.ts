import jsQR from "jsqr";
import type { PrivacyFinding } from "./types";

export function detectQRCode(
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

  const result = jsQR(pixels, width, height, {
    inversionAttempts: "attemptBoth"
  });

  if (!result) {
    return [];
  }

  const corners = [
    result.location.topLeftCorner,
    result.location.topRightCorner,
    result.location.bottomLeftCorner,
    result.location.bottomRightCorner
  ];

  const left = Math.max(
    0,
    Math.min(width, Math.min(...corners.map(p => p.x)))
  );

  const top = Math.max(
    0,
    Math.min(height, Math.min(...corners.map(p => p.y)))
  );

  const right = Math.max(
    0,
    Math.min(width, Math.max(...corners.map(p => p.x)))
  );

  const bottom = Math.max(
    0,
    Math.min(height, Math.max(...corners.map(p => p.y)))
  );

  return [
    {
      finding_id: crypto.randomUUID(),
      content_id: contentId,
      category: "qr_code",
      display_value: "[QR code content hidden]",
      confidence: 0.90,
      severity: "moderate",
      source: "computer_vision",
      bounding_box: {
        x: left / width,
        y: top / height,
        width: (right - left) / width,
        height: (bottom - top) / height
      },
      explanation:
        "A QR code may expose private links, contact information or other encoded data.",
      recommended_actions: [
        "mask",
        "blur",
        "review_manually"
      ]
    }
  ];
}
