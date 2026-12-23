import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  createRotatedImage
} from "../src/rotatedImage";

import {
  getScanProfile
} from "../src/scanProfiles";

import {
  restoreRotatedBox
} from "../src/rotationGeometry";

function setup(
  width = 4096,
  height = 2304
) {

  const source = {
    width,
    height
  } as HTMLCanvasElement;

  const context = {

    fillStyle: "",
    imageSmoothingEnabled: false,
    imageSmoothingQuality: "low",

    fillRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    scale: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    drawImage: vi.fn()

  };

  const canvas = {

    width: 0,
    height: 0,

    getContext: vi.fn(() => context)

  };

  const createElement = vi.fn(
    () => canvas
  );

  vi.stubGlobal("document", {
    createElement
  });

  return {
    source,
    context,
    canvas,
    createElement
  };

}

afterEach(() => {

  vi.unstubAllGlobals();

});

describe("MosaicVision Bounded Rotation", () => {

  it.each([
    "quick",
    "smart",
    "deep"
  ] as const)(
    "respects %s maximum dimensions",
    profileName => {

      const { source } = setup();

      const profile =
        getScanProfile(profileName);

      const result = createRotatedImage(
        source,
        30,
        profile
      );

      expect(result.canvas.width)
        .toBeLessThanOrEqual(
          profile.maxImageDimension
        );

      expect(result.canvas.height)
        .toBeLessThanOrEqual(
          profile.maxImageDimension
        );

    }
  );

  it.each([
    "quick",
    "smart",
    "deep"
  ] as const)(
    "respects %s pixel budget",
    profileName => {

      const { source } = setup();

      const profile =
        getScanProfile(profileName);

      const result = createRotatedImage(
        source,
        30,
        profile
      );

      expect(
        result.canvas.width *
        result.canvas.height
      ).toBeLessThanOrEqual(
        profile.maxImagePixels
      );

    }
  );

  it.each([
    -30,
    30,
    -90,
    90,
    180
  ])(
    "respects memory limits at %s degrees",
    angle => {

      const { source } = setup();

      const profile =
        getScanProfile("deep");

      const result = createRotatedImage(
        source,
        angle,
        profile
      );

      expect(
        result.canvas.width *
        result.canvas.height
      ).toBeLessThanOrEqual(
        profile.maxImagePixels
      );

      expect(result.canvas.width)
        .toBeLessThanOrEqual(
          profile.maxImageDimension
        );

      expect(result.canvas.height)
        .toBeLessThanOrEqual(
          profile.maxImageDimension
        );

    }
  );

  it("creates only one rotation canvas", () => {

    const {
      source,
      createElement
    } = setup();

    createRotatedImage(
      source,
      30,
      getScanProfile("deep")
    );

    expect(createElement)
      .toHaveBeenCalledTimes(1);

  });

  it("preserves original image dimensions", () => {

    const { source } = setup();

    createRotatedImage(
      source,
      30,
      getScanProfile("quick")
    );

    expect(source.width).toBe(4096);
    expect(source.height).toBe(2304);

  });

  it("retains full virtual rotation geometry", () => {

    const { source } = setup();

    const result = createRotatedImage(
      source,
      30,
      getScanProfile("quick")
    );

    expect(result.geometry.sourceWidth)
      .toBe(4096);

    expect(result.geometry.sourceHeight)
      .toBe(2304);

    expect(result.geometry.rotatedWidth)
      .toBeGreaterThan(result.canvas.width);

  });

  it("applies the correct canvas scale", () => {

    const {
      source,
      context
    } = setup();

    const result = createRotatedImage(
      source,
      30,
      getScanProfile("quick")
    );

    expect(context.scale)
      .toHaveBeenCalledWith(

        result.canvas.width /
          result.geometry.rotatedWidth,

        result.canvas.height /
          result.geometry.rotatedHeight

      );

  });

  it("does not enlarge small images", () => {

    const {
      source,
      context
    } = setup(400, 300);

    const result = createRotatedImage(
      source,
      30,
      getScanProfile("deep")
    );

    expect(result.canvas.width)
      .toBe(result.geometry.rotatedWidth);

    expect(result.canvas.height)
      .toBe(result.geometry.rotatedHeight);

    expect(context.scale)
      .not.toHaveBeenCalled();

  });

  it("preserves normalized coordinate restoration", () => {

    const { source } = setup();

    const bounded = createRotatedImage(
      source,
      30,
      getScanProfile("quick")
    );

    const original = createRotatedImage(
      source,
      30
    );

    const box = {
      x: 0.4,
      y: 0.4,
      width: 0.1,
      height: 0.1
    };

    const restoredBounded =
      restoreRotatedBox(
        box,
        bounded.geometry
      );

    const restoredOriginal =
      restoreRotatedBox(
        box,
        original.geometry
      );

    expect(restoredBounded)
      .not.toBeNull();

    expect(restoredBounded)
      .toEqual(restoredOriginal);

  });

  it("cleans up the canvas after drawing failure", () => {

    const {
      source,
      canvas,
      context
    } = setup();

    context.drawImage.mockImplementation(
      () => {
        throw new Error("Drawing failed");
      }
    );

    expect(() => createRotatedImage(
      source,
      30,
      getScanProfile("deep")
    )).toThrow("Drawing failed");

    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);

    expect(context.restore)
      .toHaveBeenCalledOnce();

  });

  it("cleans up when the canvas context is unavailable", () => {

    const {
      source,
      canvas
    } = setup();

    canvas.getContext.mockImplementation(
      () => null as never
    );

    expect(() => createRotatedImage(
      source,
      30,
      getScanProfile("deep")
    )).toThrow(
      "Could not initialize rotation canvas."
    );

    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);

  });

  it("preserves the source after rotation failure", () => {

    const {
      source,
      context
    } = setup();

    context.drawImage.mockImplementation(
      () => {
        throw new Error("Drawing failed");
      }
    );

    expect(() => createRotatedImage(
      source,
      30,
      getScanProfile("deep")
    )).toThrow();

    expect(source.width).toBe(4096);
    expect(source.height).toBe(2304);

  });

});
