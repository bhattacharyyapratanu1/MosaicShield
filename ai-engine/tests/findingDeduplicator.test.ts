import {
  describe,
  expect,
  it
} from "vitest";

import {
  calculateFindingIoU,
  combineOCRFindings
} from "../src/findingDeduplicator";

import type {
  PrivacyFinding
} from "../src/types";

function createFinding(
  overrides: Partial<PrivacyFinding> = {}
): PrivacyFinding {

  return {
    finding_id: crypto.randomUUID(),
    content_id: "demo-content",
    category: "student_id",
    display_value: "[Hidden student ID]",
    confidence: 0.85,
    severity: "high",
    source: "ocr",
    bounding_box: {
      x: 0.1,
      y: 0.2,
      width: 0.4,
      height: 0.1
    },
    explanation: "Student identification detected.",
    recommended_actions: [
      "mask",
      "review_manually"
    ],
    ...overrides
  };

}

describe("Combined OCR finding deduplication", () => {

  it("handles empty inputs", () => {
    expect(combineOCRFindings([], [])).toEqual([]);
  });

  it("preserves traditional OCR findings", () => {
    const finding = createFinding();
    expect(combineOCRFindings([finding], []))
      .toEqual([finding]);
  });

  it("preserves neural OCR findings", () => {
    const finding = createFinding();
    expect(combineOCRFindings([], [finding]))
      .toEqual([finding]);
  });

  it("combines identical overlapping findings", () => {
    expect(combineOCRFindings(
      [createFinding()],
      [createFinding()]
    )).toHaveLength(1);
  });

  it("preserves the higher confidence", () => {
    const result = combineOCRFindings(
      [createFinding({ confidence: 0.65 })],
      [createFinding({ confidence: 0.95 })]
    );
    expect(result[0]?.confidence).toBe(0.95);
  });

  it("preserves the original finding identifier", () => {
    const original = createFinding();
    const result = combineOCRFindings(
      [original],
      [createFinding({ confidence: 0.99 })]
    );
    expect(result[0]?.finding_id)
      .toBe(original.finding_id);
  });

  it("preserves separate non-overlapping regions", () => {
    const result = combineOCRFindings(
      [createFinding()],
      [createFinding({
        bounding_box: {
          x: 0.6,
          y: 0.7,
          width: 0.2,
          height: 0.1
        }
      })]
    );
    expect(result).toHaveLength(2);
  });

  it("preserves different sensitive categories", () => {
    expect(combineOCRFindings(
      [createFinding()],
      [createFinding({ category: "email" })]
    )).toHaveLength(2);
  });

  it("preserves different content identifiers", () => {
    expect(combineOCRFindings(
      [createFinding()],
      [createFinding({ content_id: "other-image" })]
    )).toHaveLength(2);
  });

  it("preserves different detection explanations", () => {
    expect(combineOCRFindings(
      [createFinding()],
      [createFinding({ explanation: "Different rule" })]
    )).toHaveLength(2);
  });

  it("preserves different severity levels", () => {
    expect(combineOCRFindings(
      [createFinding()],
      [createFinding({ severity: "critical" })]
    )).toHaveLength(2);
  });

  it("does not merge caption findings", () => {
    expect(combineOCRFindings(
      [createFinding()],
      [createFinding({ source: "caption" })]
    )).toHaveLength(2);
  });

  it("does not merge metadata findings", () => {
    expect(combineOCRFindings(
      [createFinding()],
      [createFinding({ source: "metadata" })]
    )).toHaveLength(2);
  });

  it("preserves findings without bounding boxes", () => {
    expect(combineOCRFindings(
      [createFinding({ bounding_box: null })],
      [createFinding({ bounding_box: null })]
    )).toHaveLength(2);
  });

  it("does not merge invalid bounding boxes", () => {
    const invalid = createFinding({
      bounding_box: {
        x: -1,
        y: 0.2,
        width: 0.4,
        height: 0.1
      }
    });
    expect(combineOCRFindings(
      [invalid],
      [createFinding()]
    )).toHaveLength(2);
  });

  it("combines recommended protection actions", () => {
    const result = combineOCRFindings(
      [createFinding()],
      [createFinding({
        recommended_actions: [
          "blur",
          "review_manually"
        ]
      })]
    );

    expect(result[0]?.recommended_actions)
      .toEqual([
        "mask",
        "review_manually",
        "blur"
      ]);
  });

  it("preserves protective coverage when merging", () => {
    const result = combineOCRFindings(
      [createFinding()],
      [createFinding({
        bounding_box: {
          x: 0.12,
          y: 0.2,
          width: 0.4,
          height: 0.1
        }
      })]
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.bounding_box?.x)
      .toBeCloseTo(0.1);
    expect(result[0]?.bounding_box?.width)
      .toBeCloseTo(0.42);
  });

  it("does not mutate original findings", () => {
    const traditional = [createFinding()];
    const neural = [createFinding()];
    const original = JSON.stringify([
      traditional,
      neural
    ]);

    combineOCRFindings(traditional, neural);

    expect(JSON.stringify([
      traditional,
      neural
    ])).toBe(original);
  });

  it("does not merge multiple neural findings into one", () => {
    expect(combineOCRFindings(
      [createFinding()],
      [createFinding(), createFinding()]
    )).toHaveLength(2);
  });

  it("creates independent output objects", () => {
    const original = createFinding();
    const result = combineOCRFindings([original], []);

    expect(result[0]).not.toBe(original);
    expect(result[0]?.bounding_box)
      .not.toBe(original.bounding_box);
    expect(result[0]?.recommended_actions)
      .not.toBe(original.recommended_actions);
  });

  it("calculates complete overlap correctly", () => {
    const box = {
      x: 0.1,
      y: 0.1,
      width: 0.4,
      height: 0.4
    };

    expect(calculateFindingIoU(box, box))
      .toBeCloseTo(1);
  });

  it("calculates zero overlap correctly", () => {
    expect(calculateFindingIoU(
      { x: 0, y: 0, width: 0.2, height: 0.2 },
      { x: 0.7, y: 0.7, width: 0.2, height: 0.2 }
    )).toBe(0);
  });

  it("calculates partial overlap correctly", () => {
    expect(calculateFindingIoU(
      { x: 0, y: 0, width: 0.4, height: 0.4 },
      { x: 0.2, y: 0, width: 0.4, height: 0.4 }
    )).toBeCloseTo(1 / 3);
  });

  it("rejects invalid geometry during IoU calculation", () => {
    expect(calculateFindingIoU(
      { x: 0, y: 0, width: 0, height: 0.4 },
      { x: 0, y: 0, width: 0.4, height: 0.4 }
    )).toBe(0);
  });

});
