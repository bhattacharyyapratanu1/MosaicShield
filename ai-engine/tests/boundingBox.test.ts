// MosaicShield - Word-level bounding box tests

import { describe, it, expect, beforeAll } from "vitest";
import sharp from "sharp";
import { extractImageText } from "../src/ocr";
import type { OCRResult } from "../src/types";

describe("MosaicVision Bounding Box Engine", () => {

  let result: OCRResult;

  beforeAll(async () => {

    const svg = `
      <svg width="1000" height="400"
           xmlns="http://www.w3.org/2000/svg">

        <rect width="1000" height="400" fill="white"/>

        <text x="50" y="90"
              font-size="42"
              font-family="Arial"
              fill="black">
          PRIVACY TEST
        </text>

        <text x="50" y="220"
              font-size="38"
              font-family="Arial"
              fill="black">
          Email: student@example.com
        </text>

      </svg>
    `;

    const image = await sharp(
      Buffer.from(svg)
    ).png().toBuffer();

    result = await extractImageText(image, {
      width: 1000,
      height: 400
    });

  }, 120000);

  it("extracts individual words", () => {

    expect(result.words.length).toBeGreaterThan(0);

  });

  it("returns valid normalized bounding boxes", () => {

    expect(result.words.length).toBeGreaterThan(0);

    for (const word of result.words) {

      const box = word.bounding_box;

      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);

      expect(box.width).toBeGreaterThan(0);
      expect(box.height).toBeGreaterThan(0);

      expect(box.x + box.width)
        .toBeLessThanOrEqual(1.000001);

      expect(box.y + box.height)
        .toBeLessThanOrEqual(1.000001);

    }

  });

  it("locates the sensitive email address", () => {

    const email = result.words.find(
      word => word.text === "student@example.com"
    );

    expect(email).toBeDefined();

    expect(email!.bounding_box.x)
      .toBeGreaterThan(0.05);

    expect(email!.bounding_box.y)
      .toBeGreaterThan(0.40);

    expect(email!.bounding_box.y)
      .toBeLessThan(0.60);

    expect(
      email!.bounding_box.y +
      email!.bounding_box.height
    ).toBeLessThan(0.65);

  });

  it("returns valid word confidence scores", () => {

    expect(result.words.length).toBeGreaterThan(0);

    for (const word of result.words) {

      expect(word.confidence)
        .toBeGreaterThanOrEqual(0);

      expect(word.confidence)
        .toBeLessThanOrEqual(1);

    }

  });

  it("preserves the vertical order of detected text", () => {

    const heading = result.words.find(
      word => word.text === "PRIVACY"
    );

    const email = result.words.find(
      word => word.text === "student@example.com"
    );

    expect(heading).toBeDefined();
    expect(email).toBeDefined();

    expect(heading!.bounding_box.y)
      .toBeLessThan(email!.bounding_box.y);

  });

});
