import {
  describe,
  expect,
  it
} from "vitest";

import {

  restoreTextComponent,

  restoreTextComponents

} from "../src/componentGeometry";

import {

  createRotationGeometry,

  rotatePoint

} from "../src/rotationGeometry";

import {

  polygonToBoundingBox

} from "../src/polygonGeometry";

import type {

  SpatialTextComponent

} from "../src/spatialText";

function createComponent(
  angle: number
): SpatialTextComponent {

  const geometry = createRotationGeometry(
    1000,
    500,
    angle
  );

  const original = [

    { x: 200, y: 150 },

    { x: 400, y: 150 },

    { x: 400, y: 200 },

    { x: 200, y: 200 }

  ];

  const polygon = original.map(point => {

    const rotated = rotatePoint(
      point,
      geometry
    );

    return {

      x: rotated.x / geometry.rotatedWidth,

      y: rotated.y / geometry.rotatedHeight

    };

  });

  const box = polygonToBoundingBox(polygon);

  if (!box) {

    throw new Error(
      "Unable to construct synthetic component."
    );

  }

  return {

    text: "DEMO SCHOOL",

    confidence: 0.95,

    bounding_box: box,

    polygons: [polygon]

  };

}

describe("Rotation-aware component geometry", () => {

  it.each([

    0, -30, 30, -90, 90, 180

  ])("restores coordinates at %s degrees", angle => {

    const geometry = createRotationGeometry(
      1000,
      500,
      angle
    );

    const result = restoreTextComponent(

      createComponent(angle),

      geometry

    );

    expect(result).not.toBeNull();

    expect(result?.bounding_box.x)
      .toBeCloseTo(0.2);

    expect(result?.bounding_box.y)
      .toBeCloseTo(0.3);

    expect(result?.bounding_box.width)
      .toBeCloseTo(0.2);

    expect(result?.bounding_box.height)
      .toBeCloseTo(0.1);

  });

  it("preserves component text and confidence", () => {

    const result = restoreTextComponent(

      createComponent(30),

      createRotationGeometry(1000, 500, 30)

    );

    expect(result?.text)
      .toBe("DEMO SCHOOL");

    expect(result?.confidence)
      .toBe(0.95);

  });

  it("preserves restored polygons", () => {

    const result = restoreTextComponent(

      createComponent(-30),

      createRotationGeometry(1000, 500, -30)

    );

    expect(result?.polygons)
      .toHaveLength(1);

    expect(result?.polygons?.[0])
      .toHaveLength(4);

    expect(result?.polygons?.[0]?.[0]?.x)
      .toBeCloseTo(0.2);

    expect(result?.polygons?.[0]?.[0]?.y)
      .toBeCloseTo(0.3);

  });

  it("uses bounding-box fallback without polygons", () => {

    const component = createComponent(90);

    delete component.polygons;

    const result = restoreTextComponent(

      component,

      createRotationGeometry(1000, 500, 90)

    );

    expect(result).not.toBeNull();

    expect(result?.bounding_box.x)
      .toBeCloseTo(0.2);

    expect(result?.bounding_box.y)
      .toBeCloseTo(0.3);

    expect(result?.bounding_box.width)
      .toBeCloseTo(0.2);

    expect(result?.bounding_box.height)
      .toBeCloseTo(0.1);

    expect(result?.polygons)
      .toBeUndefined();

  });

  it("falls back when polygon geometry is invalid", () => {

    const component = createComponent(90);

    component.polygons = [[

      { x: 0, y: 0 },

      { x: 0, y: 0 },

      { x: 0, y: 0 },

      { x: 0, y: 0 }

    ]];

    const result = restoreTextComponent(

      component,

      createRotationGeometry(1000, 500, 90)

    );

    expect(result).not.toBeNull();

    expect(result?.bounding_box.x)
      .toBeCloseTo(0.2);

    expect(result?.bounding_box.y)
      .toBeCloseTo(0.3);

    expect(result?.polygons)
      .toBeUndefined();

  });

  it("preserves component reading order", () => {

    const first = createComponent(30);

    const second = {

      ...createComponent(30),

      text: "SECOND COMPONENT"

    };

    const result = restoreTextComponents(

      [first, second],

      createRotationGeometry(1000, 500, 30)

    );

    expect(result?.map(
      component => component.text
    )).toEqual([

      "DEMO SCHOOL",

      "SECOND COMPONENT"

    ]);

  });

  it("rejects an invalid component", () => {

    const component = createComponent(30);

    delete component.polygons;

    component.bounding_box.width = -1;

    expect(

      restoreTextComponent(

        component,

        createRotationGeometry(1000, 500, 30)

      )

    ).toBeNull();

  });

  it("discards incomplete component collections", () => {

    const valid = createComponent(30);

    const invalid = createComponent(30);

    delete invalid.polygons;

    invalid.bounding_box.width = -1;

    expect(

      restoreTextComponents(

        [valid, invalid],

        createRotationGeometry(1000, 500, 30)

      )

    ).toBeUndefined();

  });

  it("handles empty component collections", () => {

    expect(

      restoreTextComponents(

        [],

        createRotationGeometry(1000, 500, 30)

      )

    ).toBeUndefined();

  });

  it("does not mutate original components", () => {

    const component = createComponent(30);

    const original = JSON.stringify(component);

    restoreTextComponent(

      component,

      createRotationGeometry(1000, 500, 30)

    );

    expect(JSON.stringify(component))
      .toBe(original);

  });

});
