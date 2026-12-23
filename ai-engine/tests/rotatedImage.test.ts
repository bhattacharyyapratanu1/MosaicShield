import {
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  createRotatedImage
} from "../src/rotatedImage";

function setup(width = 800, height = 600) {

  const context = {
    fillStyle: "",
    imageSmoothingEnabled: false,
    imageSmoothingQuality: "",
    fillRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    drawImage: vi.fn()
  };

  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => context)
  };

  const source = {
    width,
    height
  } as HTMLCanvasElement;

  vi.stubGlobal("document", {
    createElement: vi.fn(() => canvas)
  });

  return { source, canvas, context };

}

describe("MosaicVision Rotated Image Engine", () => {

  it("preserves dimensions at zero degrees", () => {
    const { source } = setup();
    const result = createRotatedImage(source, 0);

    expect(result.canvas.width).toBe(800);
    expect(result.canvas.height).toBe(600);
  });

  it("swaps dimensions at 90 degrees", () => {
    const { source } = setup();
    const result = createRotatedImage(source, 90);

    expect(result.canvas.width).toBe(600);
    expect(result.canvas.height).toBe(800);
  });

  it("supports negative rotation", () => {
    const { source, context } = setup();

    createRotatedImage(source, -90);

    expect(context.rotate)
      .toHaveBeenCalledWith(-Math.PI / 2);
  });

  it("expands the canvas at 45 degrees", () => {
    const { source } = setup();
    const result = createRotatedImage(source, 45);

    expect(result.canvas.width).toBe(990);
    expect(result.canvas.height).toBe(990);
  });

  it("uses a white background", () => {
    const { source, context } = setup();

    createRotatedImage(source, 0);

    expect(context.fillStyle).toBe("#ffffff");

    expect(context.fillRect)
      .toHaveBeenCalledWith(0, 0, 800, 600);
  });

  it("enables high quality image smoothing", () => {
    const { source, context } = setup();

    createRotatedImage(source, 30);

    expect(context.imageSmoothingEnabled).toBe(true);
    expect(context.imageSmoothingQuality).toBe("high");
  });

  it("rotates around the canvas center", () => {
    const { source, context } = setup();

    createRotatedImage(source, 90);

    expect(context.translate)
      .toHaveBeenCalledWith(300, 400);
  });

  it("draws the source image at the correct offset", () => {
    const { source, context } = setup();

    createRotatedImage(source, 30);

    expect(context.drawImage)
      .toHaveBeenCalledWith(source, -400, -300);
  });

  it("preserves the original image dimensions", () => {
    const { source } = setup();

    createRotatedImage(source, 45);

    expect(source.width).toBe(800);
    expect(source.height).toBe(600);
  });

  it("returns the rotation geometry", () => {
    const { source } = setup();
    const result = createRotatedImage(source, 30);

    expect(result.geometry.angleDegrees).toBe(30);
    expect(result.geometry.sourceWidth).toBe(800);
    expect(result.geometry.sourceHeight).toBe(600);
  });

  it("restores the canvas drawing state", () => {
    const { source, context } = setup();

    createRotatedImage(source, 30);

    expect(context.save).toHaveBeenCalledOnce();
    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("restores drawing state even when drawing fails", () => {
    const { source, context } = setup();

    context.drawImage.mockImplementation(() => {
      throw new Error("Drawing failed");
    });

    expect(() => createRotatedImage(source, 30))
      .toThrow("Drawing failed");

    expect(context.restore).toHaveBeenCalledOnce();
  });

  it("rejects invalid image dimensions", () => {
    const { source } = setup(0, 600);

    expect(() => createRotatedImage(source, 30))
      .toThrow();
  });

  it("rejects invalid rotation angles", () => {
    const { source } = setup();

    expect(() => createRotatedImage(source, NaN))
      .toThrow();
  });

  it("handles unavailable canvas contexts", () => {
    const { source, canvas } = setup();

    canvas.getContext.mockImplementation(
      () => null as never
    );

    expect(() => createRotatedImage(source, 30))
      .toThrow("Could not initialize rotation canvas.");
  });

});

import { afterEach } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
});
