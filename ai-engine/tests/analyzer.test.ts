// MosaicShield - End-to-end image analysis tests

import {
  describe,
  it,
  expect,
  beforeAll
} from "vitest";

import sharp from "sharp";

import {
  analyzeImage
} from "../src/analyzer";

import type {
  ImageAnalysisOutput
} from "../src/analyzer";

describe("MosaicVision Unified Analysis Engine", () => {

  let result: ImageAnalysisOutput;

  beforeAll(async () => {

    const svg = `
      <svg width="1000" height="400"
           xmlns="http://www.w3.org/2000/svg">

        <rect width="1000" height="400" fill="white"/>

        <text x="50" y="80"
              font-size="42"
              font-family="Arial"
              fill="black">
          DEMO STUDENT CARD
        </text>

        <text x="50" y="180"
              font-size="38"
              font-family="Arial"
              fill="black">
          Student ID: DEMO2026
        </text>

        <text x="50" y="280"
              font-size="38"
              font-family="Arial"
              fill="black">
          Email: student@example.com
        </text>

      </svg>
    `;

    const image = await sharp(
      Buffer.from(svg)
    )
      .jpeg({ quality: 95 })
      .withExif({
        IFD3: {
          GPSLatitudeRef: "N",
          GPSLatitude: "22/1 30/1 0/1",
          GPSLongitudeRef: "E",
          GPSLongitude: "88/1 30/1 0/1"
        }
      })
      .toBuffer();

    result = await analyzeImage({
      content_id: "integration-demo-001",
      image,
      dimensions: {
        width: 1000,
        height: 400
      },
      caption: "Contact me at +91 99999 00000"
    });

  }, 120000);

  it("completes the unified image analysis", () => {

    expect(result.status).toBe("success");
    expect(result.warnings).toHaveLength(0);

  });

  it("detects sensitive information from the image", () => {

    expect(result.findings.some(
      item =>
        item.category === "email" &&
        item.source === "ocr"
    )).toBe(true);

    expect(result.findings.some(
      item =>
        item.category === "student_id" &&
        item.source === "ocr"
    )).toBe(true);

  });

  it("detects embedded GPS metadata", () => {

    const gps = result.findings.find(
      item => item.category === "gps_metadata"
    );

    expect(gps).toBeDefined();
    expect(gps!.severity).toBe("critical");

    expect(gps!.recommended_actions)
      .toContain("remove_metadata");

    expect(gps!.bounding_box).toBeNull();

  });

  it("detects sensitive information in captions", () => {

    const phone = result.findings.find(
      item =>
        item.category === "phone_number" &&
        item.source === "caption"
    );

    expect(phone).toBeDefined();

    expect(phone!.recommended_actions)
      .toContain("rewrite_caption");

  });

  it("provides image regions for visual protection", () => {

    const email = result.findings.find(
      item =>
        item.category === "email" &&
        item.source === "ocr"
    );

    expect(email).toBeDefined();

    expect(email!.bounding_box).not.toBeNull();

    expect(email!.bounding_box!.width)
      .toBeGreaterThan(0);

    expect(email!.bounding_box!.height)
      .toBeGreaterThan(0);

    expect(email!.recommended_actions)
      .toContain("mask");

  });

  it("does not expose raw sensitive information", () => {

    const output = JSON.stringify(result);

    expect(output)
      .not.toContain("student@example.com");

    expect(output)
      .not.toContain("99999 00000");

    expect(output)
      .not.toContain("DEMO2026");

    expect(output)
      .not.toContain("22.5");

    expect(output)
      .not.toContain("88.5");

  });

  it("preserves the content identifier", () => {

    expect(result.content_id)
      .toBe("integration-demo-001");

    expect(result.findings.length)
      .toBeGreaterThan(0);

    for (const finding of result.findings) {

      expect(finding.content_id)
        .toBe("integration-demo-001");

    }

  });

  it("assigns unique finding identifiers", () => {

    const identifiers = result.findings.map(
      item => item.finding_id
    );

    expect(new Set(identifiers).size)
      .toBe(identifiers.length);

  });

});
