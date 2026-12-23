import {
  describe,
  it,
  expect
} from "vitest";

import {
  detectSensitiveSurroundings
} from "../src/surroundingsDetector";

describe("MosaicVision Surroundings Detection", () => {

  const contentId = "synthetic-surroundings-test";

  it("detects Indian vehicle registration numbers", () => {
    const result = detectSensitiveSurroundings(
      "WB 00 AB 1234",
      contentId
    );

    expect(result.some(
      f => f.category === "other"
    )).toBe(true);
  });

  it("detects compact vehicle registration numbers", () => {
    const result = detectSensitiveSurroundings(
      "WB00AB1234",
      contentId
    );

    expect(result).toHaveLength(1);
  });

  it("detects Bharat Series registrations", () => {
    const result = detectSensitiveSurroundings(
      "26 BH 1234 AA",
      contentId
    );

    expect(result.some(
      f => f.category === "other"
    )).toBe(true);
  });

  it("detects school names", () => {
    const result = detectSensitiveSurroundings(
      "Demo Public School",
      contentId
    );

    expect(result.some(
      f => f.category === "institution"
    )).toBe(true);
  });

  it("detects college names", () => {
    const result = detectSensitiveSurroundings(
      "Demo Engineering College",
      contentId
    );

    expect(result.some(
      f => f.category === "institution"
    )).toBe(true);
  });

  it("detects university names", () => {
    const result = detectSensitiveSurroundings(
      "Demo Technical University",
      contentId
    );

    expect(result.some(
      f => f.category === "institution"
    )).toBe(true);
  });

  it("detects street names", () => {
    const result = detectSensitiveSurroundings(
      "Demo Park Road",
      contentId
    );

    expect(result.some(
      f => f.category === "location_clue"
    )).toBe(true);
  });

  it("detects house numbers", () => {
    const result = detectSensitiveSurroundings(
      "House No. 42",
      contentId
    );

    expect(result.some(
      f => f.category === "address"
    )).toBe(true);
  });

  it("detects flat numbers", () => {
    const result = detectSensitiveSurroundings(
      "Flat No. 12A",
      contentId
    );

    expect(result.some(
      f => f.category === "address"
    )).toBe(true);
  });

  it("detects labelled postal PIN codes", () => {
    const result = detectSensitiveSurroundings(
      "PIN Code: 700000",
      contentId
    );

    expect(result.some(
      f => f.category === "location_clue"
    )).toBe(true);
  });

  it("detects organization names", () => {
    const result = detectSensitiveSurroundings(
      "Demo Technologies Pvt Ltd",
      contentId
    );

    expect(result.some(
      f => f.category === "institution"
    )).toBe(true);
  });

  it("hides raw vehicle registration values", () => {
    const result = detectSensitiveSurroundings(
      "WB00AB1234",
      contentId
    );

    expect(result[0]?.display_value)
      .toBe("[Hidden vehicle registration]");

    expect(JSON.stringify(result))
      .not.toContain("WB00AB1234");
  });

  it("preserves the content ID", () => {
    const result = detectSensitiveSurroundings(
      "House No. 42",
      contentId
    );

    expect(result[0]?.content_id)
      .toBe(contentId);
  });

  it("assigns high severity to address findings", () => {
    const result = detectSensitiveSurroundings(
      "House No. 42",
      contentId
    );

    expect(result[0]?.severity)
      .toBe("high");
  });

  it("supports caption analysis", () => {
    const result = detectSensitiveSurroundings(
      "House No. 42",
      contentId,
      "caption"
    );

    expect(result[0]?.source)
      .toBe("caption");

    expect(result[0]?.recommended_actions)
      .toContain("rewrite_caption");
  });

  it("does not invent image coordinates", () => {
    const result = detectSensitiveSurroundings(
      "Demo Park Road",
      contentId
    );

    expect(result[0]?.bounding_box)
      .toBeNull();
  });

  it("returns no findings for empty text", () => {
    expect(
      detectSensitiveSurroundings("", contentId)
    ).toEqual([]);
  });

  it("returns no findings for ordinary text", () => {
    expect(
      detectSensitiveSurroundings(
        "Having a wonderful day with friends.",
        contentId
      )
    ).toEqual([]);
  });

  it("ignores unlabelled six-digit numbers", () => {
    expect(
      detectSensitiveSurroundings(
        "Reference: 123456",
        contentId
      )
    ).toEqual([]);
  });

  it("detects multiple surroundings clues", () => {
    const result = detectSensitiveSurroundings(
      "Demo Public School\nWB00AB1234\nHouse No. 42",
      contentId
    );

    expect(result.map(f => f.category))
      .toEqual(expect.arrayContaining([
        "institution",
        "other",
        "address"
      ]));
  });

});
