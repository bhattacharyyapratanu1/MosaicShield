import { describe, expect, it } from "vitest";

import {
  removeDuplicateTextRegions
} from "../src/textRegionDeduplicator";

import type {
  MultiAngleTextRegion
} from "../src/multiAngleOCR";

const box = {
  x: 0.2,
  y: 0.2,
  width: 0.4,
  height: 0.2
};

function region(
  overrides: Partial<MultiAngleTextRegion> = {}
): MultiAngleTextRegion {

  return {
    text: "PM SHRI KENDRIYA VIDYALAYA KANKINARA",
    confidence: 0.95,
    angleDegrees: 0,
    bounding_box: { ...box },
    ...overrides
  };

}

describe("MosaicVision Intelligent OCR Deduplication", () => {

  it("removes duplicate text with missing spaces", () => {

    const result = removeDuplicateTextRegions([
      region({ text: "PM SHRI KENDRIYA" }),
      region({ text: "PMSHRIKENDRIYA" })
    ]);

    expect(result).toHaveLength(1);

  });

  it("removes minor OCR spelling variations", () => {

    const result = removeDuplicateTextRegions([
      region(),
      region({
        text: "PM SHRI KENDRIYA VIDYALAYA KANKARA",
        confidence: 0.91
      })
    ]);

    expect(result).toHaveLength(1);

  });

  it("retains the higher confidence spelling", () => {

    const result = removeDuplicateTextRegions([
      region({
        text: "PM SHRI KENDRIYA VIDYALAYA KANKARA",
        confidence: 0.91
      }),
      region()
    ]);

    expect(result[0]?.text)
      .toBe("PM SHRI KENDRIYA VIDYALAYA KANKINARA");

  });

  it("removes similar text with strong spatial overlap", () => {

    const result = removeDuplicateTextRegions([
      region(),
      region({
        text: "PM SHRI KENDRIYA VIDYALAYA KANKARA",
        bounding_box: { ...box, x: 0.22 }
      })
    ]);

    expect(result).toHaveLength(1);

  });

  it("preserves similar text with weak spatial overlap", () => {

    const result = removeDuplicateTextRegions([
      region(),
      region({
        text: "PM SHRI KENDRIYA VIDYALAYA KANKARA",
        bounding_box: { ...box, x: 0.4 }
      })
    ]);

    expect(result).toHaveLength(2);

  });

  it("preserves similar text at separate locations", () => {

    const result = removeDuplicateTextRegions([
      region(),
      region({
        text: "PM SHRI KENDRIYA VIDYALAYA KANKARA",
        bounding_box: { ...box, y: 0.7 }
      })
    ]);

    expect(result).toHaveLength(2);

  });

  it("preserves different student IDs", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "STUDENT2026" }),
      region({ text: "STUDENT2027" })
    ])).toHaveLength(2);

  });

  it("preserves different phone numbers", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "9876543210" }),
      region({ text: "9876543211" })
    ])).toHaveLength(2);

  });

  it("preserves different vehicle registrations", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "WB12AB1234" }),
      region({ text: "WB12AB1235" })
    ])).toHaveLength(2);

  });

  it("preserves different long numeric identifiers", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "DEMONSTRATIONSTUDENT2026" }),
      region({ text: "DEMONSTRATIONSTUDENT2027" })
    ])).toHaveLength(2);

  });

  it("preserves different email addresses", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "demonstrationusera@example.com" }),
      region({ text: "demonstrationuserb@example.com" })
    ])).toHaveLength(2);

  });

  it("preserves different short words", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "WELCOME" }),
      region({ text: "WELCOM" })
    ])).toHaveLength(2);

  });

  it("preserves incomplete text fragments", () => {

    expect(removeDuplicateTextRegions([
      region(),
      region({ text: "PM SHRI KENDRIYA" })
    ])).toHaveLength(2);

  });

  it("preserves different non-Latin text", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "\u0915".repeat(20) }),
      region({
        text: "\u0915".repeat(19) + "\u0916"
      })
    ])).toHaveLength(2);

  });

  it("preserves similar text inside oversized boxes", () => {

    expect(removeDuplicateTextRegions([
      region(),
      region({
        text: "PM SHRI KENDRIYA VIDYALAYA KANKARA",
        bounding_box: {
          x: 0.1,
          y: 0.1,
          width: 0.8,
          height: 0.8
        }
      })
    ])).toHaveLength(2);

  });

  it("handles duplicates across rotation angles", () => {

    expect(removeDuplicateTextRegions([
      region({ angleDegrees: 30 }),
      region({
        text: "PM SHRI KENDRIYA VIDYALAYA KANKARA",
        angleDegrees: -30,
        confidence: 0.91
      })
    ])).toHaveLength(1);

  });

  it("does not mutate original input", () => {

    const input = [
      region(),
      region({
        text: "PM SHRI KENDRIYA VIDYALAYA KANKARA"
      })
    ];

    const original = structuredClone(input);

    removeDuplicateTextRegions(input);

    expect(input).toEqual(original);

  });

  it("preserves unrelated overlapping text", () => {

    expect(removeDuplicateTextRegions([
      region({ text: "DEMONSTRATION PUBLIC SCHOOL" }),
      region({ text: "CENTRAL GOVERNMENT HOSPITAL" })
    ])).toHaveLength(2);

  });

});
