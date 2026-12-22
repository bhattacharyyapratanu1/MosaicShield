import {
  describe,
  it,
  expect,
  beforeAll
} from "vitest";

import bwipjs from "bwip-js/node";
import sharp from "sharp";

import {
  analyzeImage
} from "../src/analyzer";

import type {
  ImageAnalysisOutput
} from "../src/analyzer";

describe("MosaicVision Barcode Integration", () => {

  const privateValue = "PRIVATE-DEMO-2026";

  let analysis: ImageAnalysisOutput;

  beforeAll(async () => {

    const image = await bwipjs.toBuffer({
      bcid: "code128",
      text: privateValue,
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

    analysis = await analyzeImage({
      content_id: "barcode-integration-001",
      image,
      dimensions: {
        width: info.width,
        height: info.height
      },
      pixels: new Uint8ClampedArray(data),
      caption: "Contact demo@example.com"
    });

  }, 30000);

  it("completes analysis successfully", () => {

    expect(analysis.status).toBe("success");

  });

  it("includes a barcode finding", () => {

    expect(
      analysis.findings.some(
        finding => finding.category === "barcode"
      )
    ).toBe(true);

  });

  it("preserves caption privacy detection", () => {

    expect(
      analysis.findings.some(
        finding =>
          finding.category === "email" &&
          finding.source === "caption"
      )
    ).toBe(true);

  });

  it("does not expose decoded barcode content", () => {

    expect(JSON.stringify(analysis))
      .not.toContain(privateValue);

  });

  it("preserves content IDs", () => {

    expect(
      analysis.findings.every(
        finding =>
          finding.content_id ===
          "barcode-integration-001"
      )
    ).toBe(true);

  });

  it("does not invent barcode coordinates", () => {

    const barcode = analysis.findings.find(
      finding => finding.category === "barcode"
    );

    expect(barcode).toBeDefined();
    expect(barcode?.bounding_box).toBeNull();

  });

  it("recommends manual barcode review", () => {

    const barcode = analysis.findings.find(
      finding => finding.category === "barcode"
    );

    expect(barcode?.recommended_actions)
      .toContain("review_manually");

  });

  it("returns no analysis warnings", () => {

    expect(analysis.warnings).toEqual([]);

  });

});

