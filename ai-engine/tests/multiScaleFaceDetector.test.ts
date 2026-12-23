import { describe, it, expect } from "vitest";

import {
  calculateIoU,
  calculateContainment,
  removeDuplicateFaces
} from "../src/multiScaleFaceDetector";

import type {
  BoundingBox,
  PrivacyFinding
} from "../src/types";

const box: BoundingBox = {
  x: 0.1,
  y: 0.1,
  width: 0.2,
  height: 0.2
};

function makeFinding(
  id: string,
  confidence: number,
  boundingBox: BoundingBox | null
): PrivacyFinding {
  return {
    finding_id: id,
    content_id: "test-photo",
    category: "face",
    display_value: "[Face detected]",
    confidence,
    severity: "moderate",
    source: "computer_vision",
    bounding_box: boundingBox,
    explanation: "Test face detection",
    recommended_actions: [
      "blur",
      "mask",
      "review_manually"
    ]
  };
}

describe("Multi-scale Face Detection", () => {
  it("calculates identical box overlap", () => {
    expect(calculateIoU(box, box))
      .toBeCloseTo(1);
  });

  it("returns zero overlap for separate boxes", () => {
    expect(calculateIoU(box, {
      x: 0.6,
      y: 0.6,
      width: 0.2,
      height: 0.2
    })).toBe(0);
  });

  it("calculates partial overlap correctly", () => {
    expect(calculateIoU(box, {
      x: 0.2,
      y: 0.1,
      width: 0.2,
      height: 0.2
    })).toBeCloseTo(1 / 3);
  });

  it("handles zero-area boxes", () => {
    const empty = {
      x: 0,
      y: 0,
      width: 0,
      height: 0
    };

    expect(calculateIoU(empty, empty)).toBe(0);
  });

  it("detects complete containment", () => {
    expect(calculateContainment(box, {
      x: 0.15,
      y: 0.15,
      width: 0.05,
      height: 0.05
    })).toBeCloseTo(1);
  });

  it("returns zero containment for separate boxes", () => {
    expect(calculateContainment(box, {
      x: 0.7,
      y: 0.7,
      width: 0.1,
      height: 0.1
    })).toBe(0);
  });

  it("removes identical duplicate detections", () => {
    const result = removeDuplicateFaces([
      makeFinding("face-1", 0.9, box),
      makeFinding("face-2", 0.7, box)
    ]);

    expect(result).toHaveLength(1);
  });

  it("keeps the highest-confidence duplicate", () => {
    const result = removeDuplicateFaces([
      makeFinding("low", 0.5, box),
      makeFinding("high", 0.95, box)
    ]);

    expect(result[0]?.finding_id).toBe("high");
  });

  it("preserves separate faces", () => {
    const result = removeDuplicateFaces([
      makeFinding("face-1", 0.9, box),
      makeFinding("face-2", 0.85, {
        x: 0.6,
        y: 0.6,
        width: 0.2,
        height: 0.2
      })
    ]);

    expect(result).toHaveLength(2);
  });

  it("removes contained duplicate boxes", () => {
    const result = removeDuplicateFaces([
      makeFinding("large", 0.9, box),
      makeFinding("small", 0.7, {
        x: 0.15,
        y: 0.15,
        width: 0.05,
        height: 0.05
      })
    ]);

    expect(result).toHaveLength(1);
  });

  it("handles empty detection results", () => {
    expect(removeDuplicateFaces([])).toEqual([]);
  });

  it("ignores findings without bounding boxes", () => {
    const result = removeDuplicateFaces([
      makeFinding("invalid", 0.9, null)
    ]);

    expect(result).toEqual([]);
  });

  it("preserves nearby faces with limited overlap", () => {
    const result = removeDuplicateFaces([
      makeFinding("face-1", 0.9, box),
      makeFinding("face-2", 0.85, {
        x: 0.27,
        y: 0.1,
        width: 0.2,
        height: 0.2
      })
    ]);

    expect(result).toHaveLength(2);
  });

  it("does not mutate the original findings array", () => {
    const original = [
      makeFinding("low", 0.5, box),
      makeFinding("high", 0.95, box)
    ];

    removeDuplicateFaces(original);

    expect(original).toHaveLength(2);
    expect(original[0]?.finding_id).toBe("low");
  });
});
