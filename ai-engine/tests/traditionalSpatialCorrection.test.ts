// MosaicShield - Spatial text correction tests

import { describe, it, expect } from "vitest";

import {
  separateSpatialText
} from "../src/traditionalSpatialCorrection";

import type {
  OCRResult,
  OCRWord
} from "../src/types";

function word(
  text: string,
  x: number,
  y: number,
  width = 0.10,
  height = 0.05
): OCRWord {

  return {
    text,
    confidence: 0.95,
    bounding_box: {
      x,
      y,
      width,
      height
    }
  };
}

function input(
  text: string,
  words: OCRWord[]
): OCRResult {

  return {
    text,
    words,
    confidence: 0.95
  };
}

describe("Traditional Spatial Correction", () => {

  it("separates distant text columns", () => {

    const ocr = input(
      "Email DEMO PUBLIC SCHOOL",
      [
        word("Email", 0.1, 0.2),
        word("DEMO", 0.58, 0.2, 0.06),
        word("PUBLIC", 0.65, 0.2, 0.07),
        word("SCHOOL", 0.73, 0.2, 0.08)
      ]
    );

    expect(separateSpatialText(ocr).text)
      .toBe("Email\nDEMO PUBLIC SCHOOL");
  });

  it("preserves legitimate institution names", () => {

    const ocr = input(
      "DEMO PUBLIC SCHOOL",
      [
        word("DEMO", 0.1, 0.2),
        word("PUBLIC", 0.22, 0.2),
        word("SCHOOL", 0.34, 0.2)
      ]
    );

    expect(separateSpatialText(ocr).text)
      .toBe(ocr.text);
  });

  it("preserves original character positions", () => {

    const ocr = input(
      "Email   School",
      [
        word("Email", 0.1, 0.2),
        word("School", 0.7, 0.2)
      ]
    );

    const result = separateSpatialText(ocr);

    expect(result.text.length)
      .toBe(ocr.text.length);

    expect(result.text.indexOf("School"))
      .toBe(ocr.text.indexOf("School"));
  });

  it("does not mutate the original OCR result", () => {

    const ocr = input(
      "Email School",
      [
        word("Email", 0.1, 0.2),
        word("School", 0.7, 0.2)
      ]
    );

    separateSpatialText(ocr);

    expect(ocr.text).toBe("Email School");
  });

  it("preserves existing line breaks", () => {

    const ocr = input(
      "Email\nSchool",
      [
        word("Email", 0.1, 0.2),
        word("School", 0.7, 0.2)
      ]
    );

    expect(separateSpatialText(ocr).text)
      .toBe(ocr.text);
  });

  it("preserves text without coordinates", () => {

    const ocr = input(
      "Student ID: DEMO2026",
      []
    );

    expect(separateSpatialText(ocr).text)
      .toBe(ocr.text);
  });

  it("preserves unmatched sensitive text", () => {

    const ocr = input(
      "Student ID: DEMO2026",
      [
        word("Student", 0.1, 0.2),
        word("ID:", 0.22, 0.2)
      ]
    );

    expect(separateSpatialText(ocr).text)
      .toContain("DEMO2026");
  });

  it("preserves repeated text occurrences", () => {

    const ocr = input(
      "School School",
      [
        word("School", 0.1, 0.2),
        word("School", 0.7, 0.2)
      ]
    );

    expect(separateSpatialText(ocr).text)
      .toBe("School\nSchool");
  });

  it("preserves word coordinates and confidence", () => {

    const ocr = input(
      "Email School",
      [
        word("Email", 0.1, 0.2),
        word("School", 0.7, 0.2)
      ]
    );

    const result = separateSpatialText(ocr);

    expect(result.words).toEqual(ocr.words);
    expect(result.confidence).toBe(ocr.confidence);
  });

  it("preserves non-whitespace separators", () => {

    const ocr = input(
      "Email:School",
      [
        word("Email", 0.1, 0.2),
        word("School", 0.7, 0.2)
      ]
    );

    expect(separateSpatialText(ocr).text)
      .toBe(ocr.text);
  });

});
