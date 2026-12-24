// MosaicShield - Spatial OCR integration regression tests

import { describe, it, expect } from "vitest";

import {
  mapSensitiveRegions,
  mapSurroundingsRegions
} from "../src/regionMapper";

import type {
  OCRWord,
  OCRResult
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

describe("Spatial OCR Integration", () => {

  it("localizes institutions independently of distant text", () => {

    const ocr = input(
      "NOTICE DEMO PUBLIC SCHOOL",
      [
        word("NOTICE", 0.05, 0.2),
        word("DEMO", 0.58, 0.2, 0.06),
        word("PUBLIC", 0.65, 0.2, 0.07),
        word("SCHOOL", 0.73, 0.2, 0.08)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "spatial-001"
    );

    const localized = findings.filter(
      item =>
        item.category === "institution" &&
        item.bounding_box !== null
    );

    expect(localized).toHaveLength(1);

    expect(localized[0]!.bounding_box!.x)
      .toBeCloseTo(0.58);

    expect(localized[0]!.bounding_box!.width)
      .toBeCloseTo(0.23);
  });

  it("does not automatically protect disconnected phrases", () => {

    const ocr = input(
      "Greenfield College",
      [
        word("Greenfield", 0.05, 0.2, 0.20),
        word("College", 0.70, 0.2, 0.20)
      ]
    );

    const findings = mapSurroundingsRegions(
      ocr, "spatial-002"
    );

    expect(findings).toHaveLength(1);

    expect(findings[0]!.bounding_box)
      .toBeNull();

    expect(findings[0]!.recommended_actions)
      .toEqual(["review_manually"]);
  });

  it("preserves disconnected student ID warnings", () => {

    const ocr = input(
      "Student ID: DEMO2026",
      [
        word("Student", 0.05, 0.2, 0.15),
        word("ID:", 0.22, 0.2, 0.08),
        word("DEMO2026", 0.70, 0.2, 0.20)
      ]
    );

    const findings = mapSensitiveRegions(
      ocr, "spatial-003"
    ).filter(
      item => item.category === "student_id"
    );

    expect(findings).toHaveLength(1);

    expect(findings[0]!.bounding_box)
      .toBeNull();

    expect(findings[0]!.recommended_actions)
      .toEqual(["review_manually"]);
  });

  it("preserves localized and disconnected IDs independently", () => {

    const ocr = input(
      "Student ID: DEMO2026\nStudent ID: TEST2027",
      [
        word("Student", 0.05, 0.2, 0.15),
        word("ID:", 0.22, 0.2, 0.08),
        word("DEMO2026", 0.32, 0.2, 0.20),

        word("Student", 0.05, 0.6, 0.15),
        word("ID:", 0.22, 0.6, 0.08),
        word("TEST2027", 0.70, 0.6, 0.20)
      ]
    );

    const findings = mapSensitiveRegions(
      ocr, "spatial-004"
    ).filter(
      item => item.category === "student_id"
    );

    expect(findings).toHaveLength(2);

    expect(findings.filter(
      item => item.bounding_box !== null
    )).toHaveLength(1);

    expect(findings.filter(
      item => item.bounding_box === null
    )).toHaveLength(1);

    expect(findings[0]!.finding_id)
      .not.toBe(findings[1]!.finding_id);
  });

  it("does not duplicate unchanged email occurrences", () => {

    const ocr = input(
      "student@example.com NOTICE",
      [
        word("student@example.com", 0.05, 0.2, 0.35),
        word("NOTICE", 0.75, 0.2, 0.15)
      ]
    );

    const findings = mapSensitiveRegions(
      ocr, "spatial-005"
    );

    expect(findings).toHaveLength(1);

    expect(findings[0]!.category)
      .toBe("email");

    expect(findings[0]!.bounding_box)
      .not.toBeNull();
  });

  it("preserves repeated emails across spatial boundaries", () => {

    const ocr = input(
      "student@example.com student@example.com",
      [
        word("student@example.com", 0.05, 0.2, 0.30),
        word("student@example.com", 0.65, 0.2, 0.30)
      ]
    );

    const findings = mapSensitiveRegions(
      ocr, "spatial-006"
    );

    expect(findings).toHaveLength(2);

    expect(findings[0]!.bounding_box!.x)
      .toBeCloseTo(0.05);

    expect(findings[1]!.bounding_box!.x)
      .toBeCloseTo(0.65);
  });

  it("does not expose internal occurrence positions", () => {

    const ocr = input(
      "student@example.com NOTICE",
      [
        word("student@example.com", 0.05, 0.2, 0.35),
        word("NOTICE", 0.75, 0.2, 0.15)
      ]
    );

    const findings = mapSensitiveRegions(
      ocr, "spatial-007"
    );

    expect(findings).toHaveLength(1);

    expect(findings[0]).not.toHaveProperty("start");
    expect(findings[0]).not.toHaveProperty("end");
    expect(findings[0]).not.toHaveProperty("finding");

    expect(JSON.stringify(findings))
      .not.toContain("student@example.com");
  });

  it("preserves manual review for invalid coordinates", () => {

    const ocr = input(
      "Student ID: DEMO2026",
      [
        word("Student", 0.05, 0.2, 0.15),
        word("ID:", 0.22, 0.2, 0.08),
        word("DEMO2026", 0.95, 0.2, 0.30)
      ]
    );

    const findings = mapSensitiveRegions(
      ocr, "spatial-008"
    ).filter(
      item => item.category === "student_id"
    );

    expect(findings).toHaveLength(1);

    expect(findings[0]!.bounding_box)
      .toBeNull();

    expect(findings[0]!.recommended_actions)
      .toEqual(["review_manually"]);
  });

});
