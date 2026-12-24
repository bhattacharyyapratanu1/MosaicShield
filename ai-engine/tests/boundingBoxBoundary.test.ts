import {
  describe,
  expect,
  it
} from "vitest";

import {
  mapNeuralRegions
} from "../src/neuralRegionMapper";

import {
  calculateFindingIoU
} from "../src/findingDeduplicator";

import type {
  BoundingBox
} from "../src/types";

const validBox: BoundingBox = {

  x: 0.1,
  y: 0.1,
  width: 0.3,
  height: 0.2

};

const invalidBoxes: BoundingBox[] = [

  {
    x: 1,
    y: 0.2,
    width: 0.0000000001,
    height: 0.1
  },

  {
    x: 0.2,
    y: 1,
    width: 0.1,
    height: 0.0000000001
  },

  {
    x: 1.0000000001,
    y: 0.2,
    width: 0.0000000001,
    height: 0.1
  },

  {
    x: 0.2,
    y: 1.0000000001,
    width: 0.1,
    height: 0.0000000001
  },

  {
    x: -0.1,
    y: 0.2,
    width: 0.2,
    height: 0.1
  },

  {
    x: 0.2,
    y: -0.1,
    width: 0.1,
    height: 0.2
  },

  {
    x: 0.2,
    y: 0.2,
    width: 0,
    height: 0.1
  },

  {
    x: 0.2,
    y: 0.2,
    width: 0.1,
    height: 0
  }

];

describe("Protective bounding-box boundaries", () => {

  it.each(invalidBoxes)(
    "rejects invalid mapper coordinates %#",
    box => {

      const findings = mapNeuralRegions(

        [{
          text: "demo@example.com",
          confidence: 0.95,
          bounding_box: box
        }],

        "boundary-test"

      );

      expect(findings).toHaveLength(1);

      expect(findings[0]?.bounding_box)
        .toBeNull();

      expect(findings[0]?.recommended_actions)
        .toEqual(["review_manually"]);

    }
  );

  it.each(invalidBoxes)(
    "rejects invalid IoU coordinates %#",
    box => {

      expect(
        calculateFindingIoU(box, validBox)
      ).toBe(0);

      expect(
        calculateFindingIoU(validBox, box)
      ).toBe(0);

      expect(
        calculateFindingIoU(box, box)
      ).toBe(0);

    }
  );

  it("preserves a valid full-image region", () => {

    const box = {

      x: 0,
      y: 0,
      width: 1,
      height: 1

    };

    const findings = mapNeuralRegions(

      [{
        text: "demo@example.com",
        confidence: 0.95,
        bounding_box: box
      }],

      "boundary-test"

    );

    expect(findings[0]?.bounding_box)
      .toEqual(box);

    expect(
      calculateFindingIoU(box, box)
    ).toBe(1);

  });

  it("clamps tiny floating-point overflow", () => {

    const findings = mapNeuralRegions(

      [{
        text: "demo@example.com",
        confidence: 0.95,

        bounding_box: {

          x: 0.8,
          y: 0.8,
          width: 0.2000000001,
          height: 0.2000000001

        }
      }],

      "boundary-test"

    );

    const box = findings[0]?.bounding_box;

    expect(box).not.toBeNull();
    expect(box).toBeDefined();

    if (!box) {

      throw new Error(
        "Expected a valid bounding box."
      );

    }

    expect(box.width).toBeGreaterThan(0);
    expect(box.height).toBeGreaterThan(0);

    expect(box.x + box.width)
      .toBeLessThanOrEqual(1);

    expect(box.y + box.height)
      .toBeLessThanOrEqual(1);

  });

});
