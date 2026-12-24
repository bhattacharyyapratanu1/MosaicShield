import {
  describe,
  expect,
  it
} from "vitest";

import {
  reconstructSpatialText
} from "../src/spatialText";

import type {
  NeuralTextRegion
} from "../src/spatialText";

function region(
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  confidence = 0.95
): NeuralTextRegion {

  return {

    text,

    mean: confidence,

    box: [
      [x, y],
      [x + width, y],
      [x + width, y + height],
      [x, y + height]
    ]

  };

}

describe("OCR component preservation", () => {

  it("preserves a single original component", () => {

    const result = reconstructSpatialText([

      region("DEMO SCHOOL", 100, 100, 200, 40)

    ], 1000, 500);

    expect(result).toHaveLength(1);

    expect(result[0]?.components)
      .toHaveLength(1);

    expect(result[0]?.components?.[0]?.text)
      .toBe("DEMO SCHOOL");

  });

  it("preserves merged text components", () => {

    const result = reconstructSpatialText([

      region("DEMO", 100, 100, 100, 40),

      region("SCHOOL", 210, 100, 140, 40)

    ], 1000, 500);

    expect(result).toHaveLength(1);

    expect(result[0]?.text)
      .toBe("DEMO SCHOOL");

    expect(result[0]?.components?.map(
      component => component.text
    )).toEqual(["DEMO", "SCHOOL"]);

  });

  it("preserves original component coordinates", () => {

    const result = reconstructSpatialText([

      region("DEMO", 100, 100, 100, 40),

      region("SCHOOL", 210, 100, 140, 40)

    ], 1000, 500);

    const components = result[0]?.components;

    expect(components?.[0]?.bounding_box.x)
      .toBeCloseTo(0.1);

    expect(components?.[0]?.bounding_box.width)
      .toBeCloseTo(0.1);

    expect(components?.[1]?.bounding_box.x)
      .toBeCloseTo(0.21);

    expect(components?.[1]?.bounding_box.width)
      .toBeCloseTo(0.14);

  });

  it("preserves individual confidence scores", () => {

    const result = reconstructSpatialText([

      region("DEMO", 100, 100, 100, 40, 0.95),

      region("SCHOOL", 210, 100, 140, 40, 0.80)

    ], 1000, 500);

    expect(result[0]?.confidence)
      .toBe(0.80);

    expect(result[0]?.components?.map(
      component => component.confidence
    )).toEqual([0.95, 0.80]);

  });

  it("preserves individual polygons", () => {

    const result = reconstructSpatialText([

      region("DEMO", 100, 100, 100, 40),

      region("SCHOOL", 210, 100, 140, 40)

    ], 1000, 500);

    const components = result[0]?.components;

    expect(components?.[0]?.polygons)
      .toHaveLength(1);

    expect(components?.[1]?.polygons)
      .toHaveLength(1);

    expect(components?.[0]?.polygons?.[0])
      .toHaveLength(4);

    expect(components?.[1]?.polygons?.[0])
      .toHaveLength(4);

  });

  it("preserves correct component reading order", () => {

    const result = reconstructSpatialText([

      region("SCHOOL", 210, 100, 140, 40),

      region("DEMO", 100, 100, 100, 40)

    ], 1000, 500);

    expect(result[0]?.components?.map(
      component => component.text
    )).toEqual(["DEMO", "SCHOOL"]);

  });

  it("preserves three adjacent components", () => {

    const result = reconstructSpatialText([

      region("DEMO", 100, 100, 100, 40),

      region("PUBLIC", 210, 100, 100, 40),

      region("SCHOOL", 320, 100, 140, 40)

    ], 1000, 500);

    expect(result).toHaveLength(1);

    expect(result[0]?.components?.map(
      component => component.text
    )).toEqual([
      "DEMO",
      "PUBLIC",
      "SCHOOL"
    ]);

  });

  it("keeps components from separate rows apart", () => {

    const result = reconstructSpatialText([

      region("DEMO SCHOOL", 100, 100, 200, 40),

      region("SECOND ROW", 100, 300, 200, 40)

    ], 1000, 500);

    expect(result).toHaveLength(2);

    expect(result[0]?.components)
      .toHaveLength(1);

    expect(result[1]?.components)
      .toHaveLength(1);

  });

  it("does not mutate original OCR input", () => {

    const input = [

      region("DEMO", 100, 100, 100, 40),

      region("SCHOOL", 210, 100, 140, 40)

    ];

    const original = JSON.stringify(input);

    reconstructSpatialText(input, 1000, 500);

    expect(JSON.stringify(input))
      .toBe(original);

  });

  it("handles empty OCR input", () => {

    expect(
      reconstructSpatialText([], 1000, 500)
    ).toEqual([]);

  });

});
