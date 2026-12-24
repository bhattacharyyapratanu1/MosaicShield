// MosaicShield - Traditional OCR spatial grouping tests

import { describe, it, expect } from "vitest";

import {
  isValidSpatialBox,
  calculateVerticalOverlap,
  calculateHorizontalGap,
  canGroupTraditionalWords,
  groupTraditionalWords
} from "../src/traditionalSpatialText";

import type { OCRWord } from "../src/types";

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

describe("Traditional OCR Spatial Intelligence", () => {

  it("accepts valid normalized coordinates", () => {
    expect(
      isValidSpatialBox(word("Demo", 0.1, 0.2).bounding_box)
    ).toBe(true);
  });

  it("rejects negative coordinates", () => {
    expect(
      isValidSpatialBox(word("Demo", -0.1, 0.2).bounding_box)
    ).toBe(false);
  });

  it("rejects zero width", () => {
    expect(
      isValidSpatialBox(word("Demo", 0.1, 0.2, 0).bounding_box)
    ).toBe(false);
  });

  it("rejects zero height", () => {
    expect(
      isValidSpatialBox(word("Demo", 0.1, 0.2, 0.1, 0).bounding_box)
    ).toBe(false);
  });

  it("rejects non-finite coordinates", () => {
    expect(
      isValidSpatialBox(word("Demo", NaN, 0.2).bounding_box)
    ).toBe(false);
  });

  it("rejects out-of-bounds regions", () => {
    expect(
      isValidSpatialBox(word("Demo", 0.95, 0.2).bounding_box)
    ).toBe(false);
  });

  it("calculates complete vertical overlap", () => {
    expect(
      calculateVerticalOverlap(
        word("Demo", 0.1, 0.2).bounding_box,
        word("School", 0.22, 0.2).bounding_box
      )
    ).toBeCloseTo(1);
  });

  it("calculates partial vertical overlap", () => {
    expect(
      calculateVerticalOverlap(
        word("Demo", 0.1, 0.2).bounding_box,
        word("School", 0.22, 0.225).bounding_box
      )
    ).toBeCloseTo(0.5);
  });

  it("returns zero for separate rows", () => {
    expect(
      calculateVerticalOverlap(
        word("Demo", 0.1, 0.2).bounding_box,
        word("School", 0.22, 0.4).bounding_box
      )
    ).toBe(0);
  });

  it("calculates horizontal distance", () => {
    expect(
      calculateHorizontalGap(
        word("Demo", 0.1, 0.2).bounding_box,
        word("School", 0.23, 0.2).bounding_box
      )
    ).toBeCloseTo(0.03);
  });

  it("groups neighboring words", () => {
    expect(
      canGroupTraditionalWords(
        word("Demo", 0.1, 0.2),
        word("School", 0.22, 0.2)
      )
    ).toBe(true);
  });

  it("separates distant columns", () => {
    expect(
      canGroupTraditionalWords(
        word("Email", 0.1, 0.2),
        word("School", 0.7, 0.2)
      )
    ).toBe(false);
  });

  it("separates different text rows", () => {
    expect(
      canGroupTraditionalWords(
        word("Demo", 0.1, 0.2),
        word("School", 0.22, 0.4)
      )
    ).toBe(false);
  });

  it("rejects reversed reading order", () => {
    expect(
      canGroupTraditionalWords(
        word("School", 0.5, 0.2),
        word("Demo", 0.1, 0.2)
      )
    ).toBe(false);
  });

  it("permits slight bounding box overlap", () => {
    expect(
      canGroupTraditionalWords(
        word("Demo", 0.1, 0.2),
        word("School", 0.19, 0.2)
      )
    ).toBe(true);
  });

  it("rejects excessive bounding box overlap", () => {
    expect(
      canGroupTraditionalWords(
        word("Demo", 0.1, 0.2),
        word("School", 0.12, 0.2)
      )
    ).toBe(false);
  });

  it("rejects extreme text size differences", () => {
    expect(
      canGroupTraditionalWords(
        word("Demo", 0.1, 0.2, 0.1, 0.10),
        word("School", 0.22, 0.2, 0.1, 0.02)
      )
    ).toBe(false);
  });

  it("rejects empty words", () => {
    expect(
      canGroupTraditionalWords(
        word("", 0.1, 0.2),
        word("School", 0.22, 0.2)
      )
    ).toBe(false);
  });

  it("rejects invalid aspect ratios", () => {
    expect(
      canGroupTraditionalWords(
        word("Demo", 0.1, 0.2),
        word("School", 0.22, 0.2),
        { aspectRatio: 0 }
      )
    ).toBe(false);
  });

  it("adjusts spacing for wide images", () => {
    const first = word("Demo", 0.1, 0.2);
    const second = word("School", 0.25, 0.2);

    expect(
      canGroupTraditionalWords(
        first,
        second,
        { aspectRatio: 1 }
      )
    ).toBe(true);

    expect(
      canGroupTraditionalWords(
        first,
        second,
        { aspectRatio: 2 }
      )
    ).toBe(false);
  });

  it("handles empty input", () => {
    expect(groupTraditionalWords([])).toEqual([]);
  });

  it("preserves a single valid word", () => {
    const groups = groupTraditionalWords([
      word("School", 0.1, 0.2)
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toHaveLength(1);
  });

  it("preserves legitimate institution names", () => {
    const groups = groupTraditionalWords([
      word("DEMO", 0.1, 0.2),
      word("PUBLIC", 0.22, 0.2),
      word("SCHOOL", 0.34, 0.2)
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toHaveLength(3);
  });

  it("separates email and institution columns", () => {
    const groups = groupTraditionalWords([
      word("medium@example.com", 0.08, 0.2, 0.15),
      word("DEMO", 0.58, 0.2, 0.06),
      word("PUBLIC", 0.65, 0.2, 0.07),
      word("SCHOOL", 0.73, 0.2, 0.08)
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0]).toHaveLength(1);
    expect(groups[1]).toHaveLength(3);
  });

  it("does not group across invalid coordinates", () => {
    const groups = groupTraditionalWords([
      word("First", 0.1, 0.2),
      word("Invalid", -1, 0.2),
      word("Second", 0.22, 0.2)
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0]).toHaveLength(1);
    expect(groups[1]).toHaveLength(1);
  });

});
