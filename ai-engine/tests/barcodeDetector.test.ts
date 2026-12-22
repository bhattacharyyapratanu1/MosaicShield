import { describe, it, expect } from "vitest";
import bwipjs from "bwip-js/node";
import sharp from "sharp";
import { detectBarcode } from "../src/barcodeDetector";

async function createBarcode(
  format: string,
  value: string
) {

  const image = await bwipjs.toBuffer({
    bcid: format,
    text: value,
    scale: 4,
    height: 25,
    includetext: false,
    paddingwidth: 20,
    paddingheight: 20,
    backgroundcolor: "FFFFFF"
  });

  const { data, info } = await sharp(image)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return {
    pixels: new Uint8ClampedArray(data),
    width: info.width,
    height: info.height
  };

}

describe("MosaicVision Barcode Detection", () => {

  it("detects Code 128 barcodes", async () => {

    const image = await createBarcode(
      "code128",
      "DEMO-STUDENT-2026"
    );

    const findings = detectBarcode(
      image.pixels,
      image.width,
      image.height,
      "barcode-001"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]?.category).toBe("barcode");

  });

  it("detects Code 39 barcodes", async () => {

    const image = await createBarcode(
      "code39",
      "DEMO12345"
    );

    const findings = detectBarcode(
      image.pixels,
      image.width,
      image.height,
      "barcode-002"
    );

    expect(findings).toHaveLength(1);

  });

  it("detects EAN-13 barcodes", async () => {

    const image = await createBarcode(
      "ean13",
      "5901234123457"
    );

    const findings = detectBarcode(
      image.pixels,
      image.width,
      image.height,
      "barcode-003"
    );

    expect(findings).toHaveLength(1);

  });

  it("hides decoded barcode content", async () => {

    const privateValue = "PRIVATE-DEMO-98765";

    const image = await createBarcode(
      "code128",
      privateValue
    );

    const findings = detectBarcode(
      image.pixels,
      image.width,
      image.height,
      "barcode-004"
    );

    expect(findings).toHaveLength(1);

    expect(JSON.stringify(findings))
      .not.toContain(privateValue);

    expect(findings[0]?.display_value)
      .toBe("[Barcode content hidden]");

  });

  it("preserves the correct content ID", async () => {

    const image = await createBarcode(
      "code128",
      "DEMO123456"
    );

    const findings = detectBarcode(
      image.pixels,
      image.width,
      image.height,
      "barcode-content-test"
    );

    expect(findings[0]?.content_id)
      .toBe("barcode-content-test");

  });

  it("recommends manual review", async () => {

    const image = await createBarcode(
      "code128",
      "DEMO-REVIEW"
    );

    const findings = detectBarcode(
      image.pixels,
      image.width,
      image.height,
      "barcode-006"
    );

    expect(findings[0]?.recommended_actions)
      .toContain("review_manually");

  });

  it("returns no findings for a blank image", () => {

    const pixels = new Uint8ClampedArray(
      400 * 200 * 4
    ).fill(255);

    const findings = detectBarcode(
      pixels,
      400,
      200,
      "blank-image"
    );

    expect(findings).toEqual([]);

  });

  it("rejects invalid pixel data", () => {

    expect(() => detectBarcode(
      new Uint8ClampedArray(10),
      400,
      200,
      "invalid-image"
    )).toThrow("Invalid image pixel data.");

  });

});

