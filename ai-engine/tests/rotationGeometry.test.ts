import { describe, expect, it } from "vitest";

import {
  createRotationGeometry,
  rotatePoint,
  restorePoint,
  restoreRotatedBox
} from "../src/rotationGeometry";

describe("MosaicVision Rotation Geometry", () => {

  it("preserves dimensions at zero degrees", () => {

    const g = createRotationGeometry(800, 600, 0);

    expect(g.rotatedWidth).toBe(800);
    expect(g.rotatedHeight).toBe(600);

  });

  it("swaps dimensions at 90 degrees", () => {

    const g = createRotationGeometry(800, 600, 90);

    expect(g.rotatedWidth).toBe(600);
    expect(g.rotatedHeight).toBe(800);

  });

  it("swaps dimensions at negative 90 degrees", () => {

    const g = createRotationGeometry(800, 600, -90);

    expect(g.rotatedWidth).toBe(600);
    expect(g.rotatedHeight).toBe(800);

  });

  it("preserves dimensions at 180 degrees", () => {

    const g = createRotationGeometry(800, 600, 180);

    expect(g.rotatedWidth).toBe(800);
    expect(g.rotatedHeight).toBe(600);

  });

  it("expands canvas at 45 degrees", () => {

    const g = createRotationGeometry(800, 600, 45);

    expect(g.rotatedWidth).toBe(990);
    expect(g.rotatedHeight).toBe(990);

  });

  it("preserves the image center", () => {

    const g = createRotationGeometry(800, 600, 30);

    const p = rotatePoint(
      { x: 400, y: 300 },
      g
    );

    expect(p.x).toBeCloseTo(g.rotatedWidth / 2);
    expect(p.y).toBeCloseTo(g.rotatedHeight / 2);

  });

  it.each([0, 30, -30, 60, -60, 90, -90, 180])(
    "restores original point after rotation by %i degrees",
    angle => {

      const g = createRotationGeometry(
        4096, 2304, angle
      );

      const original = { x: 739, y: 1891 };

      const rotated = rotatePoint(original, g);

      const restored = restorePoint(rotated, g);

      expect(restored.x).toBeCloseTo(original.x, 8);
      expect(restored.y).toBeCloseTo(original.y, 8);

    }
  );

  it("preserves bounding box at zero degrees", () => {

    const g = createRotationGeometry(800, 600, 0);

    const box = {
      x: 0.2,
      y: 0.3,
      width: 0.4,
      height: 0.2
    };

    const restored = restoreRotatedBox(box, g);

    expect(restored).not.toBeNull();
    expect(restored!.x).toBeCloseTo(box.x);
    expect(restored!.y).toBeCloseTo(box.y);
    expect(restored!.width).toBeCloseTo(box.width);
    expect(restored!.height).toBeCloseTo(box.height);

  });

  it("restores a bounding box rotated by 90 degrees", () => {

    const g = createRotationGeometry(800, 600, 90);

    const restored = restoreRotatedBox({

      x: 0.5,
      y: 0.2,
      width: 0.2,
      height: 0.4

    }, g);

    expect(restored).not.toBeNull();
    expect(restored!.x).toBeCloseTo(0.2);
    expect(restored!.y).toBeCloseTo(0.3);
    expect(restored!.width).toBeCloseTo(0.4);
    expect(restored!.height).toBeCloseTo(0.2);

  });

  it("clamps restored coordinates to image boundaries", () => {

    const g = createRotationGeometry(800, 600, 45);

    const restored = restoreRotatedBox({

      x: 0,
      y: 0,
      width: 1,
      height: 1

    }, g);

    expect(restored).not.toBeNull();
    expect(restored!.x).toBeCloseTo(0);
    expect(restored!.y).toBeCloseTo(0);
    expect(restored!.width).toBeCloseTo(1);
    expect(restored!.height).toBeCloseTo(1);

  });

  it("rejects a box entirely outside the source image", () => {

    const g = createRotationGeometry(800, 600, 45);

    expect(restoreRotatedBox({

      x: 0,
      y: 0,
      width: 0.01,
      height: 0.01

    }, g)).toBeNull();

  });

  it("rejects negative coordinates", () => {

    const g = createRotationGeometry(800, 600, 0);

    expect(restoreRotatedBox({

      x: -0.1,
      y: 0.2,
      width: 0.3,
      height: 0.2

    }, g)).toBeNull();

  });

  it("rejects zero-area bounding boxes", () => {

    const g = createRotationGeometry(800, 600, 0);

    expect(restoreRotatedBox({

      x: 0.2,
      y: 0.2,
      width: 0,
      height: 0.3

    }, g)).toBeNull();

  });

  it("rejects non-finite coordinates", () => {

    const g = createRotationGeometry(800, 600, 0);

    expect(restoreRotatedBox({

      x: NaN,
      y: 0.2,
      width: 0.3,
      height: 0.3

    }, g)).toBeNull();

  });

  it("rejects bounding boxes exceeding normalized boundaries", () => {

    const g = createRotationGeometry(800, 600, 0);

    expect(restoreRotatedBox({

      x: 0.9,
      y: 0.2,
      width: 0.3,
      height: 0.3

    }, g)).toBeNull();

  });

  it("rejects invalid image dimensions", () => {

    expect(() =>
      createRotationGeometry(0, 600, 30)
    ).toThrow();

    expect(() =>
      createRotationGeometry(800, -600, 30)
    ).toThrow();

    expect(() =>
      createRotationGeometry(800.5, 600, 30)
    ).toThrow();

  });

  it("rejects invalid rotation angles", () => {

    expect(() =>
      createRotationGeometry(800, 600, NaN)
    ).toThrow();

    expect(() =>
      createRotationGeometry(800, 600, Infinity)
    ).toThrow();

  });

  it("does not mutate the original bounding box", () => {

    const g = createRotationGeometry(800, 600, 30);

    const box = {
      x: 0.2,
      y: 0.3,
      width: 0.4,
      height: 0.2
    };

    const original = { ...box };

    restoreRotatedBox(box, g);

    expect(box).toEqual(original);

  });

});
