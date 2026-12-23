import { describe, expect, it } from "vitest";

import {
  calculatePolygonArea,
  normalizeTextPolygon,
  polygonToBoundingBox,
  restoreTextPolygon
} from "../src/polygonGeometry";

import {
  createRotationGeometry,
  rotatePoint,
  restoreRotatedBox
} from "../src/rotationGeometry";

const rectangle = [
  { x: 0.2, y: 0.3 },
  { x: 0.6, y: 0.3 },
  { x: 0.6, y: 0.4 },
  { x: 0.2, y: 0.4 }
];

describe("MosaicVision Polygon Geometry", () => {

  it("calculates rectangular polygon area", () => {
    expect(calculatePolygonArea(rectangle))
      .toBeCloseTo(0.04);
  });

  it("handles reversed polygon orientation", () => {
    expect(calculatePolygonArea(
      [...rectangle].reverse()
    )).toBeCloseTo(0.04);
  });

  it("rejects empty polygons", () => {
    expect(calculatePolygonArea([])).toBe(0);
  });

  it("rejects polygons with fewer than three points", () => {
    expect(calculatePolygonArea(
      rectangle.slice(0, 2)
    )).toBe(0);
  });

  it("rejects non-finite coordinates", () => {
    expect(calculatePolygonArea([
      ...rectangle,
      { x: NaN, y: 0.5 }
    ])).toBe(0);
  });

  it("rejects collinear polygons", () => {
    expect(calculatePolygonArea([
      { x: 0.1, y: 0.1 },
      { x: 0.2, y: 0.2 },
      { x: 0.3, y: 0.3 }
    ])).toBeCloseTo(0);
  });

  it("normalizes OCR pixel coordinates", () => {

    const polygon = normalizeTextPolygon([
      [200, 150],
      [600, 150],
      [600, 200],
      [200, 200]
    ], 1000, 500);

    expect(polygon).toEqual(rectangle);

  });

  it("rejects invalid image dimensions", () => {

    expect(normalizeTextPolygon([
      [0, 0], [10, 0],
      [10, 10], [0, 10]
    ], 0, 100)).toBeNull();

  });

  it("rejects malformed coordinate arrays", () => {

    expect(normalizeTextPolygon([
      [0, 0], [10],
      [10, 10], [0, 10]
    ], 100, 100)).toBeNull();

  });

  it("rejects zero-area OCR polygons", () => {

    expect(normalizeTextPolygon([
      [10, 10], [10, 10],
      [10, 10], [10, 10]
    ], 100, 100)).toBeNull();

  });

  it("requires four original OCR points", () => {

    expect(normalizeTextPolygon([
      [0, 0], [10, 0], [10, 10]
    ], 100, 100)).toBeNull();

  });

  it("calculates a normalized bounding box", () => {

    const box = polygonToBoundingBox(rectangle);

    expect(box?.x).toBeCloseTo(0.2);
    expect(box?.y).toBeCloseTo(0.3);
    expect(box?.width).toBeCloseTo(0.4);
    expect(box?.height).toBeCloseTo(0.1);

  });

  it("bounds partially visible polygons", () => {

    const box = polygonToBoundingBox([
      { x: -0.2, y: 0.2 },
      { x: 0.4, y: 0.2 },
      { x: 0.4, y: 0.5 },
      { x: -0.2, y: 0.5 }
    ]);

    expect(box?.x).toBe(0);
    expect(box?.width).toBeCloseTo(0.4);

  });

  it("rejects polygons completely outside the image", () => {

    expect(polygonToBoundingBox([
      { x: 1.2, y: 0.2 },
      { x: 1.4, y: 0.2 },
      { x: 1.4, y: 0.5 },
      { x: 1.2, y: 0.5 }
    ])).toBeNull();

  });

  it("rejects empty polygon bounding boxes", () => {
    expect(polygonToBoundingBox([])).toBeNull();
  });

  it.each([0, -30, 30, -90, 90, 180])(
    "restores original polygon at %s degrees",
    angle => {

      const geometry = createRotationGeometry(
        1000, 500, angle
      );

      const rotated = rectangle.map(point => {

        const result = rotatePoint({
          x: point.x * 1000,
          y: point.y * 500
        }, geometry);

        return {
          x: result.x / geometry.rotatedWidth,
          y: result.y / geometry.rotatedHeight
        };

      });

      const restored = restoreTextPolygon(
        rotated,
        geometry
      );

      expect(restored).not.toBeNull();

      restored!.forEach((point, index) => {

        expect(point.x)
          .toBeCloseTo(rectangle[index]!.x, 8);

        expect(point.y)
          .toBeCloseTo(rectangle[index]!.y, 8);

      });

    }
  );

  it("preserves polygon area after inverse rotation", () => {

    const geometry = createRotationGeometry(
      1000, 500, 30
    );

    const rotated = rectangle.map(point => {

      const result = rotatePoint({
        x: point.x * 1000,
        y: point.y * 500
      }, geometry);

      return {
        x: result.x / geometry.rotatedWidth,
        y: result.y / geometry.rotatedHeight
      };

    });

    const restored = restoreTextPolygon(
      rotated,
      geometry
    );

    expect(calculatePolygonArea(restored!))
      .toBeCloseTo(0.04, 8);

  });

  it("produces tighter boxes than rectangular restoration", () => {

    const geometry = createRotationGeometry(
      1000, 500, 30
    );

    const rotated = rectangle.map(point => {

      const result = rotatePoint({
        x: point.x * 1000,
        y: point.y * 500
      }, geometry);

      return {
        x: result.x / geometry.rotatedWidth,
        y: result.y / geometry.rotatedHeight
      };

    });

    const oldBox = restoreRotatedBox(
      polygonToBoundingBox(rotated)!,
      geometry
    );

    const newBox = polygonToBoundingBox(
      restoreTextPolygon(rotated, geometry)!
    );

    expect(oldBox).not.toBeNull();
    expect(newBox).not.toBeNull();

    const oldArea =
      oldBox!.width * oldBox!.height;

    const newArea =
      newBox!.width * newBox!.height;

    expect(newArea).toBeLessThan(oldArea);
    expect(newArea).toBeCloseTo(0.04, 8);

  });

  it("rejects invalid restoration geometry", () => {

    const geometry = createRotationGeometry(
      1000, 500, 30
    );

    expect(restoreTextPolygon(rectangle, {
      ...geometry,
      sourceWidth: 0
    })).toBeNull();

  });

  it("rejects empty polygons during restoration", () => {

    expect(restoreTextPolygon(
      [],
      createRotationGeometry(1000, 500, 30)
    )).toBeNull();

  });

  it("does not mutate original polygon coordinates", () => {

    const original = structuredClone(rectangle);

    restoreTextPolygon(
      rectangle,
      createRotationGeometry(1000, 500, 30)
    );

    polygonToBoundingBox(rectangle);

    expect(rectangle).toEqual(original);

  });

});
