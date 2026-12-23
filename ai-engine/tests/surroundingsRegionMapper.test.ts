// MosaicShield - Surroundings localization tests

import { describe, it, expect } from "vitest";

import {
  mapSurroundingsRegions
} from "../src/regionMapper";

import type {
  OCRResult,
  OCRWord
} from "../src/types";

function createWord(
  text: string,
  x: number,
  y: number,
  width: number,
  height = 0.05,
  confidence = 0.95
): OCRWord {
  return {
    text,
    confidence,
    bounding_box: {
      x,
      y,
      width,
      height
    }
  };
}

function createOCR(
  text: string,
  words: OCRWord[]
): OCRResult {
  return {
    text,
    confidence: 0.95,
    words
  };
}

describe("MosaicVision Surroundings Region Mapper", () => {

  it("localizes a vehicle registration number", () => {

    const ocr = createOCR(
      "WB 02 AB 1234",
      [
        createWord("WB", 0.10, 0.20, 0.08),
        createWord("02", 0.20, 0.20, 0.08),
        createWord("AB", 0.30, 0.20, 0.08),
        createWord("1234", 0.40, 0.20, 0.15)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-001"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.category).toBe("other");
    expect(findings[0]!.bounding_box!.x)
      .toBeCloseTo(0.10);
    expect(findings[0]!.bounding_box!.width)
      .toBeCloseTo(0.45);
  });

  it("localizes compact vehicle registrations", () => {

    const ocr = createOCR(
      "WB02AB1234",
      [
        createWord("WB02AB1234", 0.20, 0.40, 0.35)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-002"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.bounding_box)
      .not.toBeNull();
  });

  it("localizes Bharat Series registrations", () => {

    const ocr = createOCR(
      "26 BH 1234 AA",
      [
        createWord("26", 0.10, 0.20, 0.08),
        createWord("BH", 0.20, 0.20, 0.08),
        createWord("1234", 0.30, 0.20, 0.15),
        createWord("AA", 0.47, 0.20, 0.08)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-003"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.bounding_box)
      .not.toBeNull();
  });

  it("localizes educational institution names", () => {

    const ocr = createOCR(
      "Greenfield College",
      [
        createWord("Greenfield", 0.10, 0.10, 0.30),
        createWord("College", 0.42, 0.10, 0.20)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-004"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.category)
      .toBe("institution");
    expect(findings[0]!.bounding_box!.width)
      .toBeCloseTo(0.52);
  });

  it("localizes street names", () => {

    const ocr = createOCR(
      "Greenfield Road",
      [
        createWord("Greenfield", 0.10, 0.30, 0.30),
        createWord("Road", 0.42, 0.30, 0.15)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-005"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.category)
      .toBe("location_clue");
    expect(findings[0]!.bounding_box)
      .not.toBeNull();
  });

  it("localizes house numbers", () => {

    const ocr = createOCR(
      "House No: 42",
      [
        createWord("House", 0.10, 0.40, 0.15),
        createWord("No:", 0.27, 0.40, 0.08),
        createWord("42", 0.37, 0.40, 0.08)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-006"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.category).toBe("address");
    expect(findings[0]!.severity).toBe("high");
    expect(findings[0]!.bounding_box)
      .not.toBeNull();
  });

  it("localizes labelled postal PIN codes", () => {

    const ocr = createOCR(
      "PIN Code: 700001",
      [
        createWord("PIN", 0.10, 0.50, 0.10),
        createWord("Code:", 0.22, 0.50, 0.15),
        createWord("700001", 0.39, 0.50, 0.20)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-007"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.category)
      .toBe("location_clue");
    expect(findings[0]!.bounding_box)
      .not.toBeNull();
  });

  it("localizes organization names", () => {

    const ocr = createOCR(
      "Demo Technologies Pvt Ltd",
      [
        createWord("Demo", 0.05, 0.20, 0.10),
        createWord("Technologies", 0.17, 0.20, 0.30),
        createWord("Pvt", 0.49, 0.20, 0.08),
        createWord("Ltd", 0.59, 0.20, 0.08)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-008"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.category)
      .toBe("institution");
    expect(findings[0]!.bounding_box)
      .not.toBeNull();
  });

  it("does not expose raw vehicle registration values", () => {

    const ocr = createOCR(
      "WB02AB1234",
      [
        createWord("WB02AB1234", 0.10, 0.20, 0.40)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-009"
    );

    expect(findings).toHaveLength(1);
    expect(JSON.stringify(findings))
      .not.toContain("WB02AB1234");
  });

  it("requires manual review without coordinates", () => {

    const ocr = createOCR("WB02AB1234", []);

    const findings = mapSurroundingsRegions(
      ocr, "image-010"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.bounding_box).toBeNull();
    expect(findings[0]!.recommended_actions)
      .toEqual(["review_manually"]);
  });

  it("rejects incomplete surroundings regions", () => {

    const ocr = createOCR(
      "WB 02 AB 1234",
      [
        createWord("WB", 0.10, 0.20, 0.08),
        createWord("02", 0.20, 0.20, 0.08)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-011"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.bounding_box).toBeNull();
  });

  it("rejects invalid bounding boxes", () => {

    const ocr = createOCR(
      "WB02AB1234",
      [
        createWord("WB02AB1234", 0.90, 0.20, 0.40)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-012"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.bounding_box).toBeNull();
  });

  it("accounts for OCR confidence", () => {

    const ocr = createOCR(
      "WB02AB1234",
      [
        createWord(
          "WB02AB1234",
          0.10, 0.20, 0.40, 0.05, 0.55
        )
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-013"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.confidence)
      .toBeCloseTo(0.55);
  });

  it("preserves repeated registrations separately", () => {

    const ocr = createOCR(
      "WB02AB1234\nWB02AB1234",
      [
        createWord("WB02AB1234", 0.10, 0.20, 0.40),
        createWord("WB02AB1234", 0.10, 0.70, 0.40)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-014"
    );

    expect(findings).toHaveLength(2);
    expect(findings[0]!.finding_id)
      .not.toBe(findings[1]!.finding_id);
    expect(findings[0]!.bounding_box!.y)
      .toBeCloseTo(0.20);
    expect(findings[1]!.bounding_box!.y)
      .toBeCloseTo(0.70);
  });

  it("ignores generic surroundings descriptions", () => {

    const ocr = createOCR(
      "my school\nmain road",
      [
        createWord("my", 0.10, 0.20, 0.10),
        createWord("school", 0.22, 0.20, 0.20),
        createWord("main", 0.10, 0.40, 0.15),
        createWord("road", 0.27, 0.40, 0.15)
      ]
    );

    expect(
      mapSurroundingsRegions(ocr, "image-015")
    ).toHaveLength(0);
  });

  it("recommends protection for localized surroundings", () => {

    const ocr = createOCR(
      "WB02AB1234",
      [
        createWord("WB02AB1234", 0.10, 0.20, 0.40)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "image-016"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]!.recommended_actions)
      .toContain("mask");
    expect(findings[0]!.recommended_actions)
      .toContain("review_manually");
    expect(findings[0]!.content_id)
      .toBe("image-016");
    expect(findings[0]!.source).toBe("ocr");
  });

});
