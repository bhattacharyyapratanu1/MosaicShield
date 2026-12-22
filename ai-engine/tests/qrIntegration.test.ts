import { describe, it, expect, beforeAll } from "vitest";
import QRCode from "qrcode";
import sharp from "sharp";
import { analyzeImage } from "../src/analyzer";
import type { ImageAnalysisOutput } from "../src/analyzer";

const privateContent =
  "https://example.com/private/DEMO2026";

let image: Buffer;
let pixels: Uint8ClampedArray;
let width: number;
let height: number;
let result: ImageAnalysisOutput;

beforeAll(async () => {

  image = await QRCode.toBuffer(privateContent, {
    width: 400,
    margin: 4,
    errorCorrectionLevel: "M"
  });

  const { data, info } = await sharp(image)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  pixels = new Uint8ClampedArray(data);
  width = info.width;
  height = info.height;

  result = await analyzeImage({
    content_id: "qr-integration-001",
    image,
    dimensions: { width, height },
    pixels,
    caption: "Contact demo@example.com"
  });

}, 30000);

describe("MosaicVision QR Integration", () => {

  it("completes the unified analysis", () => {
    expect(result.status).toBe("success");
  });

  it("detects QR codes through the main analyzer", () => {
    expect(
      result.findings.some(
        finding => finding.category === "qr_code"
      )
    ).toBe(true);
  });

  it("preserves caption detection alongside QR detection", () => {
    expect(
      result.findings.some(
        finding =>
          finding.category === "email" &&
          finding.source === "caption"
      )
    ).toBe(true);
  });

  it("does not expose decoded QR content", () => {
    expect(JSON.stringify(result))
      .not.toContain(privateContent);
  });

  it("returns a valid QR bounding box", () => {

    const finding = result.findings.find(
      item => item.category === "qr_code"
    );

    expect(finding?.bounding_box).toBeTruthy();

    const box = finding!.bounding_box!;

    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.width).toBeGreaterThan(0);
    expect(box.height).toBeGreaterThan(0);
    expect(box.x + box.width).toBeLessThanOrEqual(1);
    expect(box.y + box.height).toBeLessThanOrEqual(1);

  });

  it("preserves the original content identifier", () => {

    const finding = result.findings.find(
      item => item.category === "qr_code"
    );

    expect(finding?.content_id)
      .toBe("qr-integration-001");

  });

  it("supports callers without optional pixel data", async () => {

    const output = await analyzeImage({
      content_id: "legacy-input",
      image,
      dimensions: { width, height }
    });

    expect(output.status).toBe("success");

    expect(
      output.findings.some(
        finding => finding.category === "qr_code"
      )
    ).toBe(false);

  }, 30000);

  it("handles invalid QR pixel data without losing caption findings", async () => {

    const output = await analyzeImage({
      content_id: "invalid-pixel-input",
      image,
      dimensions: { width, height },
      pixels: new Uint8ClampedArray(10),
      caption: "Contact demo@example.com"
    });

    expect(output.status).toBe("partial");

    expect(output.warnings)
      .toContain("QR code analysis could not be completed.");

    expect(
      output.findings.some(
        finding =>
          finding.category === "email" &&
          finding.source === "caption"
      )
    ).toBe(true);

  }, 30000);

});
