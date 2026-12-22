// MosaicShield - Sensitive region mapping tests

import { describe, it, expect } from "vitest";
import { mapSensitiveRegions } from "../src/regionMapper";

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

describe("MosaicVision Sensitive Region Mapper", () => {

  it("maps an email to its correct image region", () => {

    const ocr: OCRResult = {
      text: "Email: student@example.com",
      confidence: 0.95,
      words: [
        createWord("Email:", 0.05, 0.2, 0.10),
        createWord(
          "student@example.com",
          0.20, 0.2, 0.40
        )
      ]
    };

    const findings = mapSensitiveRegions(
      ocr,
      "image-001"
    );

    const email = findings.find(
      item => item.category === "email"
    );

    expect(email).toBeDefined();
    expect(email!.bounding_box).not.toBeNull();

    expect(email!.bounding_box!.x)
      .toBeCloseTo(0.20);

    expect(email!.bounding_box!.width)
      .toBeCloseTo(0.40);

  });

  it("combines multiple words into one sensitive region", () => {

    const ocr: OCRResult = {
      text: "Student ID: DEMO2026",
      confidence: 0.95,
      words: [
        createWord("Student", 0.05, 0.3, 0.15),
        createWord("ID:", 0.22, 0.3, 0.08),
        createWord("DEMO2026", 0.32, 0.3, 0.25)
      ]
    };

    const findings = mapSensitiveRegions(
      ocr,
      "image-002"
    );

    const studentId = findings.find(
      item => item.category === "student_id"
    );

    expect(studentId).toBeDefined();

    expect(studentId!.bounding_box!.x)
      .toBeCloseTo(0.05);

    expect(studentId!.bounding_box!.width)
      .toBeCloseTo(0.52);

  });

  it("handles repeated sensitive values separately", () => {

    const ocr: OCRResult = {
      text: "student@example.com\nstudent@example.com",
      confidence: 0.95,
      words: [
        createWord(
          "student@example.com",
          0.10, 0.20, 0.40
        ),
        createWord(
          "student@example.com",
          0.10, 0.60, 0.40
        )
      ]
    };

    const findings = mapSensitiveRegions(
      ocr,
      "image-003"
    );

    expect(findings).toHaveLength(2);

    expect(findings[0]!.bounding_box!.y)
      .toBeCloseTo(0.20);

    expect(findings[1]!.bounding_box!.y)
      .toBeCloseTo(0.60);

    expect(findings[0]!.finding_id)
      .not.toBe(findings[1]!.finding_id);

  });

  it("requires manual review when coordinates are missing", () => {

    const ocr: OCRResult = {
      text: "Email: student@example.com",
      confidence: 0.95,
      words: []
    };

    const findings = mapSensitiveRegions(
      ocr,
      "image-004"
    );

    expect(findings).toHaveLength(1);

    expect(findings[0]!.bounding_box).toBeNull();

    expect(findings[0]!.recommended_actions)
      .toEqual(["review_manually"]);

  });

  it("rejects incomplete sensitive region mapping", () => {

    const ocr: OCRResult = {
      text: "Student ID: DEMO2026",
      confidence: 0.95,
      words: [
        createWord("Student", 0.05, 0.3, 0.15),
        createWord("ID:", 0.22, 0.3, 0.08)
      ]
    };

    const findings = mapSensitiveRegions(
      ocr,
      "image-005"
    );

    expect(findings).toHaveLength(1);

    expect(findings[0]!.bounding_box).toBeNull();

    expect(findings[0]!.recommended_actions)
      .toEqual(["review_manually"]);

  });

  it("does not expose raw sensitive values", () => {

    const ocr: OCRResult = {
      text: "student@example.com",
      confidence: 0.95,
      words: [
        createWord(
          "student@example.com",
          0.10, 0.20, 0.40
        )
      ]
    };

    const findings = mapSensitiveRegions(
      ocr,
      "image-006"
    );

    expect(findings).toHaveLength(1);

    expect(JSON.stringify(findings))
      .not.toContain("student@example.com");

  });

  it("returns no findings for ordinary text", () => {

    const ocr: OCRResult = {
      text: "Beautiful day",
      confidence: 0.95,
      words: [
        createWord("Beautiful", 0.1, 0.2, 0.2),
        createWord("day", 0.32, 0.2, 0.1)
      ]
    };

    expect(
      mapSensitiveRegions(ocr, "image-007")
    ).toHaveLength(0);

  });

  it("accounts for OCR word confidence", () => {

    const ocr: OCRResult = {
      text: "student@example.com",
      confidence: 0.95,
      words: [
        createWord(
          "student@example.com",
          0.10, 0.20, 0.40, 0.05, 0.60
        )
      ]
    };

    const findings = mapSensitiveRegions(
      ocr,
      "image-008"
    );

    expect(findings).toHaveLength(1);

    expect(findings[0]!.confidence)
      .toBeCloseTo(0.60);

  });

});
