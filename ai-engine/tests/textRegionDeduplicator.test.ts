import { describe, expect, it } from "vitest";

import {
  normalizeRegionText,
  calculateTextRegionIoU,
  calculateTextContainment,
  removeDuplicateTextRegions
} from "../src/textRegionDeduplicator";

import type {
  MultiAngleTextRegion
} from "../src/multiAngleOCR";

const box = {
  x: 0.2,
  y: 0.2,
  width: 0.3,
  height: 0.1
};

function region(
  overrides: Partial<MultiAngleTextRegion> = {}
): MultiAngleTextRegion {

  return {
    text: "DEMO SCHOOL",
    confidence: 0.9,
    angleDegrees: 0,
    bounding_box: { ...box },
    ...overrides
  };

}

describe("MosaicVision Text Region Deduplication", () => {

  it("normalizes uppercase and lowercase text", () => {

    expect(normalizeRegionText("DEMO SCHOOL"))
      .toBe("demo school");

  });

  it("normalizes unnecessary whitespace", () => {

    expect(normalizeRegionText("  DEMO   SCHOOL  "))
      .toBe("demo school");

  });

  it("normalizes Unicode compatibility characters", () => {

    expect(normalizeRegionText("ＡＢＣ"))
      .toBe("abc");

  });

  it("calculates identical box IoU", () => {

    expect(calculateTextRegionIoU(box, box))
      .toBeCloseTo(1);

  });

  it("returns zero IoU for separate boxes", () => {

    expect(calculateTextRegionIoU(box, {
      ...box,
      y: 0.7
    })).toBe(0);

  });

  it("calculates partial overlap correctly", () => {

    const a = {
      x: 0.1,
      y: 0.1,
      width: 0.4,
      height: 0.4
    };

    const b = {
      ...a,
      x: 0.3
    };

    expect(calculateTextRegionIoU(a, b))
      .toBeCloseTo(1 / 3);

  });

  it("calculates complete containment", () => {

    expect(calculateTextContainment(box, {
      x: 0.25,
      y: 0.22,
      width: 0.1,
      height: 0.04
    })).toBeCloseTo(1);

  });

  it("returns zero containment for separate boxes", () => {

    expect(calculateTextContainment(box, {
      ...box,
      y: 0.7
    })).toBe(0);

  });

  it("rejects invalid boxes in overlap calculations", () => {

    const invalid = {
      ...box,
      width: -1
    };

    expect(calculateTextRegionIoU(box, invalid))
      .toBe(0);

    expect(calculateTextContainment(box, invalid))
      .toBe(0);

  });

  it("removes identical duplicate regions", () => {

    expect(removeDuplicateTextRegions([
      region(),
      region()
    ])).toHaveLength(1);

  });

  it("removes duplicates detected at different angles", () => {

    expect(removeDuplicateTextRegions([
      region({ angleDegrees: 0 }),
      region({ angleDegrees: 30 }),
      region({ angleDegrees: -30 })
    ])).toHaveLength(1);

  });

  it("preserves identical text at separate locations", () => {

    expect(removeDuplicateTextRegions([
      region(),
      region({
        bounding_box: {
          ...box,
          y: 0.7
        }
      })
    ])).toHaveLength(2);

  });

  it("preserves different overlapping text", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "DEMO SCHOOL" }),
      region({ text: "DEMO ROAD" })
    ])).toHaveLength(2);

  });

  it("retains the higher confidence detection", () => {

    const result = removeDuplicateTextRegions([
      region({ confidence: 0.6 }),
      region({ confidence: 0.95 })
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]?.confidence).toBe(0.95);

  });

  it("prefers smaller rotation when confidence is equal", () => {

    const result = removeDuplicateTextRegions([
      region({ angleDegrees: 90 }),
      region({ angleDegrees: 0 })
    ]);

    expect(result[0]?.angleDegrees).toBe(0);

  });

  it("removes duplicates with normalized text", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "DEMO SCHOOL" }),
      region({ text: " demo   school " })
    ])).toHaveLength(1);

  });

  it("removes highly overlapping text regions", () => {

    expect(removeDuplicateTextRegions([
      region(),
      region({
        bounding_box: {
          ...box,
          x: 0.21
        }
      })
    ])).toHaveLength(1);

  });

  it("removes contained duplicate text regions", () => {

    expect(removeDuplicateTextRegions([
      region(),
      region({
        bounding_box: {
          x: 0.25,
          y: 0.22,
          width: 0.1,
          height: 0.04
        }
      })
    ])).toHaveLength(1);

  });

  it("preserves regions with insufficient overlap", () => {

    expect(removeDuplicateTextRegions([
      region(),
      region({
        bounding_box: {
          ...box,
          x: 0.45
        }
      })
    ])).toHaveLength(2);

  });

  it("rejects empty text", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "   " })
    ])).toHaveLength(0);

  });

  it("rejects invalid confidence values", () => {

    expect(removeDuplicateTextRegions([
      region({ confidence: NaN }),
      region({ confidence: -0.1 }),
      region({ confidence: 1.5 })
    ])).toHaveLength(0);

  });

  it("rejects invalid rotation angles", () => {

    expect(removeDuplicateTextRegions([
      region({ angleDegrees: Infinity }),
      region({ angleDegrees: NaN })
    ])).toHaveLength(0);

  });

  it("rejects invalid bounding boxes", () => {

    expect(removeDuplicateTextRegions([
      region({
        bounding_box: {
          ...box,
          width: 0
        }
      }),
      region({
        bounding_box: {
          ...box,
          x: -0.1
        }
      }),
      region({
        bounding_box: {
          ...box,
          x: 0.9
        }
      })
    ])).toHaveLength(0);

  });

  it("sorts retained regions by image position", () => {

    const result = removeDuplicateTextRegions([
      region({
        text: "BOTTOM",
        bounding_box: { ...box, y: 0.7 }
      }),
      region({
        text: "TOP",
        bounding_box: { ...box, y: 0.1 }
      })
    ]);

    expect(result.map(item => item.text))
      .toEqual(["TOP", "BOTTOM"]);

  });

  it("handles empty input", () => {

    expect(removeDuplicateTextRegions([]))
      .toEqual([]);

  });

  it("does not mutate original regions", () => {

    const input = [
      region({ confidence: 0.5 }),
      region({ confidence: 0.95 })
    ];

    const original = structuredClone(input);

    const result = removeDuplicateTextRegions(input);

    expect(input).toEqual(original);

    expect(result[0]?.bounding_box)
      .not.toBe(input[1]?.bounding_box);

  });

});
