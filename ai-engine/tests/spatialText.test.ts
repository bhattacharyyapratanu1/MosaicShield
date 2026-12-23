import { describe, it, expect } from "vitest";

import {
  reconstructSpatialText,
  type NeuralTextRegion
} from "../src/spatialText";

import {
  detectSensitiveSurroundings
} from "../src/surroundingsDetector";

function region(
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  mean = 0.95
): NeuralTextRegion {

  return {
    text,
    mean,
    box: [
      [x, y],
      [x + width, y],
      [x + width, y + height],
      [x, y + height]
    ]
  };

}

describe("MosaicVision Spatial Text Reconstruction", () => {

  it("reconstructs actual school signboard regions", () => {

    const input: NeuralTextRegion[] = [
      {
        text: "VIDYALAYA KANKINARA",
        mean: 0.9720389152828016,
        box: [
          [1633, 1832],
          [2461, 1777],
          [2468, 1877],
          [1640, 1932]
        ]
      },
      {
        text: "PM SHRI KENDRIYA",
        mean: 0.9669315554201603,
        box: [
          [739, 1891],
          [1670, 1814],
          [1681, 1955],
          [750, 2032]
        ]
      }
    ];

    const result = reconstructSpatialText(
      input, 4096, 2304
    );

    expect(result).toHaveLength(1);

    expect(result[0]?.text).toBe(
      "PM SHRI KENDRIYA VIDYALAYA KANKINARA"
    );

  });

  it("detects institutions after reconstruction", () => {

    const result = reconstructSpatialText([
      region("VIDYALAYA", 310, 100, 180, 40),
      region("KENDRIYA", 100, 100, 200, 40)
    ], 1000, 800);

    const findings = detectSensitiveSurroundings(
      result.map(r => r.text).join("\n"),
      "spatial-test"
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]?.category).toBe("institution");

  });

  it("reconstructs reversed reading order", () => {

    const result = reconstructSpatialText([
      region("School", 310, 100, 100, 40),
      region("Demo Public", 100, 100, 200, 40)
    ], 1000, 800);

    expect(result[0]?.text).toBe(
      "Demo Public School"
    );

  });

  it("combines three adjacent regions", () => {

    const result = reconstructSpatialText([
      region("School", 320, 100, 100, 40),
      region("Demo", 100, 100, 100, 40),
      region("Public", 210, 100, 100, 40)
    ], 1000, 800);

    expect(result).toHaveLength(1);

    expect(result[0]?.text).toBe(
      "Demo Public School"
    );

  });

  it("preserves separate text rows", () => {

    const result = reconstructSpatialText([
      region("Demo School", 100, 100, 200, 40),
      region("Welcome", 100, 250, 200, 40)
    ], 1000, 800);

    expect(result).toHaveLength(2);

  });

  it("does not merge distant horizontal regions", () => {

    const result = reconstructSpatialText([
      region("Demo", 100, 100, 100, 40),
      region("School", 700, 100, 100, 40)
    ], 1000, 800);

    expect(result).toHaveLength(2);

  });

  it("preserves the lower confidence score", () => {

    const result = reconstructSpatialText([
      region("Demo", 100, 100, 100, 40, 0.98),
      region("School", 210, 100, 100, 40, 0.82)
    ], 1000, 800);

    expect(result[0]?.confidence).toBe(0.82);

  });

  it("combines bounding boxes correctly", () => {

    const result = reconstructSpatialText([
      region("Demo", 100, 100, 100, 40),
      region("School", 210, 100, 100, 40)
    ], 1000, 800);

    const box = result[0]!.bounding_box;

    expect(box.x).toBeCloseTo(0.1);
    expect(box.y).toBeCloseTo(0.125);
    expect(box.width).toBeCloseTo(0.21);
    expect(box.height).toBeCloseTo(0.05);

  });

  it("clamps coordinates to image boundaries", () => {

    const result = reconstructSpatialText([
      region("Demo", -20, -10, 120, 50)
    ], 1000, 800);

    const box = result[0]!.bounding_box;

    expect(box.x).toBe(0);
    expect(box.y).toBe(0);
    expect(box.width).toBeCloseTo(0.1);
    expect(box.height).toBeCloseTo(0.05);

  });

  it("ignores empty text", () => {

    expect(reconstructSpatialText([
      region("   ", 100, 100, 100, 40)
    ], 1000, 800)).toHaveLength(0);

  });

  it("ignores invalid confidence values", () => {

    expect(reconstructSpatialText([
      region("Demo", 100, 100, 100, 40, 1.5),
      region("School", 100, 200, 100, 40, -0.5),
      region("Invalid", 100, 300, 100, 40, NaN)
    ], 1000, 800)).toHaveLength(0);

  });

  it("ignores malformed polygons", () => {

    expect(reconstructSpatialText([
      {
        text: "Invalid",
        mean: 0.95,
        box: [[100, 100], [200, 200]]
      }
    ], 1000, 800)).toHaveLength(0);

  });

  it("ignores non-finite coordinates", () => {

    expect(reconstructSpatialText([
      region("Invalid", NaN, 100, 100, 40)
    ], 1000, 800)).toHaveLength(0);

  });

  it("ignores zero-area regions", () => {

    expect(reconstructSpatialText([
      region("Invalid", 100, 100, 0, 40)
    ], 1000, 800)).toHaveLength(0);

  });

  it("ignores regions outside the image", () => {

    expect(reconstructSpatialText([
      region("Outside", 1200, 100, 100, 40)
    ], 1000, 800)).toHaveLength(0);

  });

  it("handles empty OCR output", () => {

    expect(
      reconstructSpatialText([], 1000, 800)
    ).toEqual([]);

  });

  it("rejects invalid image dimensions", () => {

    expect(() =>
      reconstructSpatialText([], 0, 800)
    ).toThrow("Invalid image dimensions.");

  });

  it("does not mutate original OCR regions", () => {

    const input = [
      region("School", 310, 100, 100, 40),
      region("Demo Public", 100, 100, 200, 40)
    ];

    const original = JSON.stringify(input);

    reconstructSpatialText(input, 1000, 800);

    expect(JSON.stringify(input)).toBe(original);

  });

});
