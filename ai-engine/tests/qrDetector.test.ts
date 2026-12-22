import { describe, it, expect, beforeAll } from "vitest";
import QRCode from "qrcode";
import sharp from "sharp";
import { detectQRCode } from "../src/qrDetector";

const privateContent =
  "https://example.com/private/student-DEMO2026";

let pixels: Uint8ClampedArray;
let width: number;
let height: number;

beforeAll(async () => {
  const image = await QRCode.toBuffer(privateContent, {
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
});

describe("MosaicVision QR Code Detection", () => {

  it("detects a valid QR code", () => {
    const findings = detectQRCode(
      pixels, width, height, "qr-test"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]?.category).toBe("qr_code");
  });

  it("does not expose decoded private content", () => {
    const findings = detectQRCode(
      pixels, width, height, "qr-test"
    );

    expect(JSON.stringify(findings))
      .not.toContain(privateContent);

    expect(findings[0]?.display_value)
      .toBe("[QR code content hidden]");
  });

  it("returns normalized bounding boxes", () => {
    const findings = detectQRCode(
      pixels, width, height, "qr-test"
    );

    const box = findings[0]?.bounding_box;

    expect(box).toBeDefined();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.width).toBeGreaterThan(0);
    expect(box!.height).toBeGreaterThan(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(1);
    expect(box!.y + box!.height).toBeLessThanOrEqual(1);
  });

  it("preserves the content identifier", () => {
    const findings = detectQRCode(
      pixels, width, height, "sample-image-001"
    );

    expect(findings[0]?.content_id)
      .toBe("sample-image-001");
  });

  it("provides protective recommendations", () => {
    const findings = detectQRCode(
      pixels, width, height, "qr-test"
    );

    expect(findings[0]?.recommended_actions)
      .toContain("mask");

    expect(findings[0]?.recommended_actions)
      .toContain("review_manually");
  });

  it("does not detect QR codes in blank images", () => {
    const blank = new Uint8ClampedArray(
      200 * 200 * 4
    ).fill(255);

    expect(
      detectQRCode(blank, 200, 200, "blank-test")
    ).toHaveLength(0);
  });

  it("rejects invalid pixel data", () => {
    expect(() =>
      detectQRCode(
        new Uint8ClampedArray(10),
        200,
        200,
        "invalid-test"
      )
    ).toThrow("Invalid image pixel data.");
  });

  it("assigns unique finding identifiers", () => {
    const first = detectQRCode(
      pixels, width, height, "qr-test"
    );

    const second = detectQRCode(
      pixels, width, height, "qr-test"
    );

    expect(first[0]?.finding_id).toBeDefined();
    expect(second[0]?.finding_id).toBeDefined();

    expect(first[0]?.finding_id)
      .not.toBe(second[0]?.finding_id);
  });

});
