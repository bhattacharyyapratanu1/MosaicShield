import { describe, expect, it } from "vitest";

import {
  reconstructSpatialText
} from "../src/spatialText";

import {
  calculatePolygonArea,
  polygonToBoundingBox
} from "../src/polygonGeometry";

import type {
  NeuralTextRegion
} from "../src/spatialText";

function sample(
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

describe("MosaicVision Polygon Preservation", () => {

  it("preserves a single original polygon", () => {

    const result = reconstructSpatialText([
      sample("DEMO SCHOOL", 100, 100, 200, 40)
    ], 1000, 500);

    expect(result).toHaveLength(1);
    expect(result[0]?.polygons).toHaveLength(1);

  });

  it("normalizes original polygon coordinates", () => {

    const result = reconstructSpatialText([
      sample("DEMO", 100, 100, 200, 50)
    ], 1000, 500);

    expect(result[0]?.polygons?.[0]).toEqual([
      { x: 0.1, y: 0.2 },
      { x: 0.3, y: 0.2 },
      { x: 0.3, y: 0.3 },
      { x: 0.1, y: 0.3 }
    ]);

  });

  it("preserves both polygons when merging text", () => {

    const result = reconstructSpatialText([
      sample("DEMO", 100, 100, 100, 30),
      sample("SCHOOL", 210, 100, 120, 30)
    ], 1000, 500);

    expect(result).toHaveLength(1);
    expect(result[0]?.text).toBe("DEMO SCHOOL");
    expect(result[0]?.polygons).toHaveLength(2);

  });

  it("preserves three polygons in a merged line", () => {

    const result = reconstructSpatialText([
      sample("DEMO", 100, 100, 80, 30),
      sample("PUBLIC", 190, 100, 90, 30),
      sample("SCHOOL", 290, 100, 100, 30)
    ], 1000, 500);

    expect(result).toHaveLength(1);
    expect(result[0]?.text)
      .toBe("DEMO PUBLIC SCHOOL");

    expect(result[0]?.polygons).toHaveLength(3);

  });

  it("preserves separate text lines independently", () => {

    const result = reconstructSpatialText([
      sample("DEMO SCHOOL", 100, 100, 200, 30),
      sample("DEMO ROAD", 100, 250, 200, 30)
    ], 1000, 500);

    expect(result).toHaveLength(2);
    expect(result[0]?.polygons).toHaveLength(1);
    expect(result[1]?.polygons).toHaveLength(1);

  });

  it("preserves individual polygon areas", () => {

    const result = reconstructSpatialText([
      sample("DEMO", 100, 100, 100, 30),
      sample("SCHOOL", 210, 100, 120, 30)
    ], 1000, 500);

    const polygons = result[0]?.polygons ?? [];

    expect(calculatePolygonArea(polygons[0]!))
      .toBeCloseTo(0.006);

    expect(calculatePolygonArea(polygons[1]!))
      .toBeCloseTo(0.0072);

  });

  it("retains less total polygon area than merged box", () => {

    const result = reconstructSpatialText([
      sample("DEMO", 100, 100, 100, 30),
      sample("SCHOOL", 230, 100, 120, 30)
    ], 1000, 500);

    const region = result[0]!;

    const polygonArea = region.polygons!.reduce(
      (sum, polygon) =>
        sum + calculatePolygonArea(polygon),
      0
    );

    const boxArea =
      region.bounding_box.width *
      region.bounding_box.height;

    expect(polygonArea).toBeLessThan(boxArea);

  });

  it("retains compatibility with rectangular boxes", () => {

    const result = reconstructSpatialText([
      sample("DEMO", 100, 100, 200, 40)
    ], 1000, 500);

    const region = result[0]!;

    const box = polygonToBoundingBox(
      region.polygons![0]!
    );

    expect(box?.x)
      .toBeCloseTo(region.bounding_box.x);

    expect(box?.y)
      .toBeCloseTo(region.bounding_box.y);

    expect(box?.width)
      .toBeCloseTo(region.bounding_box.width);

    expect(box?.height)
      .toBeCloseTo(region.bounding_box.height);

  });

  it("preserves conservative merged confidence", () => {

    const result = reconstructSpatialText([
      sample("DEMO", 100, 100, 100, 30, 0.98),
      sample("SCHOOL", 210, 100, 120, 30, 0.82)
    ], 1000, 500);

    expect(result[0]?.confidence).toBe(0.82);
    expect(result[0]?.polygons).toHaveLength(2);

  });

  it("does not mutate original OCR coordinates", () => {

    const input = [
      sample("DEMO", 100, 100, 100, 30),
      sample("SCHOOL", 210, 100, 120, 30)
    ];

    const original = structuredClone(input);

    reconstructSpatialText(input, 1000, 500);

    expect(input).toEqual(original);

  });

});
