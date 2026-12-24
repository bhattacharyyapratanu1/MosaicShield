import {
  describe,
  expect,
  it
} from "vitest";

import {

  buildComponentSpans,

  localizeSensitiveSpan

} from "../src/componentLocalizer";

import type {

  SpatialTextRegion,

  SpatialTextComponent

} from "../src/spatialText";

function component(

  text: string,

  x: number,

  width: number

): SpatialTextComponent {

  return {

    text,

    confidence: 0.95,

    bounding_box: {

      x,

      y: 0.2,

      width,

      height: 0.1

    }

  };

}

function createRegion(): SpatialTextRegion {

  return {

    text: "CONTACT demo@example.com TODAY",

    confidence: 0.95,

    bounding_box: {

      x: 0.1,

      y: 0.2,

      width: 0.8,

      height: 0.1

    },

    components: [

      component("CONTACT", 0.1, 0.15),

      component("demo@example.com", 0.3, 0.35),

      component("TODAY", 0.7, 0.2)

    ]

  };

}

describe("Sensitive component localization", () => {

  it("constructs component spans", () => {

    const spans = buildComponentSpans(
      createRegion()
    );

    expect(spans).toHaveLength(3);

  });

  it("calculates exact character offsets", () => {

    const spans = buildComponentSpans(
      createRegion()
    );

    expect(spans?.[0]?.start).toBe(0);

    expect(spans?.[0]?.end).toBe(7);

    expect(spans?.[1]?.start).toBe(8);

    expect(spans?.[1]?.end).toBe(24);

    expect(spans?.[2]?.start).toBe(25);

    expect(spans?.[2]?.end).toBe(30);

  });

  it("isolates a sensitive email component", () => {

    const box = localizeSensitiveSpan(

      createRegion(),

      8,

      24

    );

    expect(box?.x).toBeCloseTo(0.3);

    expect(box?.width).toBeCloseTo(0.35);

    expect(box?.y).toBeCloseTo(0.2);

    expect(box?.height).toBeCloseTo(0.1);

  });

  it("combines multiple sensitive components", () => {

    const box = localizeSensitiveSpan(

      createRegion(),

      0,

      24

    );

    expect(box?.x).toBeCloseTo(0.1);

    expect(box?.width).toBeCloseTo(0.55);

  });

  it("supports complete region localization", () => {

    const region = createRegion();

    const box = localizeSensitiveSpan(

      region,

      0,

      region.text.length

    );

    expect(box?.x).toBeCloseTo(0.1);

    expect(box?.width).toBeCloseTo(0.8);

  });

  it("preserves an indivisible component", () => {

    const box = localizeSensitiveSpan(

      createRegion(),

      8,

      12

    );

    expect(box?.x).toBeCloseTo(0.3);

    expect(box?.width).toBeCloseTo(0.35);

  });

  it("distinguishes repeated text by position", () => {

    const region: SpatialTextRegion = {

      text: "DEMO DEMO",

      confidence: 0.95,

      bounding_box: {

        x: 0.1,

        y: 0.2,

        width: 0.7,

        height: 0.1

      },

      components: [

        component("DEMO", 0.1, 0.2),

        component("DEMO", 0.6, 0.2)

      ]

    };

    const first = localizeSensitiveSpan(

      region,

      0,

      4

    );

    const second = localizeSensitiveSpan(

      region,

      5,

      9

    );

    expect(first?.x).toBeCloseTo(0.1);

    expect(second?.x).toBeCloseTo(0.6);

  });

  it("rejects missing components", () => {

    const region = createRegion();

    delete region.components;

    expect(buildComponentSpans(region))
      .toBeNull();

  });

  it("rejects empty component collections", () => {

    const region = createRegion();

    region.components = [];

    expect(buildComponentSpans(region))
      .toBeNull();

  });

  it("rejects inconsistent component text", () => {

    const region = createRegion();

    region.text = "UNRELATED TEXT";

    expect(buildComponentSpans(region))
      .toBeNull();

  });

  it("rejects invalid component coordinates", () => {

    const region = createRegion();

    region.components![1]!.bounding_box.x = -0.2;

    expect(buildComponentSpans(region))
      .toBeNull();

  });

  it("rejects non-finite geometry", () => {

    const region = createRegion();

    region.components![1]!.bounding_box.width = NaN;

    expect(buildComponentSpans(region))
      .toBeNull();

  });

  it("rejects out-of-bounds geometry", () => {

    const region = createRegion();

    region.components![1]!.bounding_box.width = 0.9;

    expect(buildComponentSpans(region))
      .toBeNull();

  });

  it("rejects zero-area components", () => {

    const region = createRegion();

    region.components![1]!.bounding_box.height = 0;

    expect(buildComponentSpans(region))
      .toBeNull();

  });

  it.each([

    [-1, 10],

    [10, 10],

    [15, 10],

    [0, 100],

    [1.5, 10],

    [0, 10.5],

    [NaN, 10],

    [0, Infinity]

  ])("rejects invalid span %s to %s", (start, end) => {

    expect(

      localizeSensitiveSpan(

        createRegion(),

        start,

        end

      )

    ).toBeNull();

  });

  it("rejects separator-only spans", () => {

    expect(

      localizeSensitiveSpan(

        createRegion(),

        7,

        8

      )

    ).toBeNull();

  });

  it("returns independent bounding boxes", () => {

    const region = createRegion();

    const spans = buildComponentSpans(region);

    spans![0]!.bounding_box.x = 0.5;

    expect(

      region.components?.[0]?.bounding_box.x

    ).toBeCloseTo(0.1);

  });

  it("does not mutate original regions", () => {

    const region = createRegion();

    const original = JSON.stringify(region);

    localizeSensitiveSpan(region, 8, 24);

    expect(JSON.stringify(region))
      .toBe(original);

  });

});
