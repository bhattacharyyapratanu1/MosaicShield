import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  prepareScanImage,
  releaseScanImage
} from "../src/scanImage";

import {
  getScanProfile
} from "../src/scanProfiles";

function sourceCanvas(
  width = 800,
  height = 600
): HTMLCanvasElement {

  return {
    width,
    height
  } as HTMLCanvasElement;

}

function createMockContext() {

  return {

    fillStyle: "",
    imageSmoothingEnabled: false,
    imageSmoothingQuality: "low",

    fillRect: vi.fn(),
    drawImage: vi.fn()

  };

}

let context: ReturnType<typeof createMockContext>;

let temporaryCanvas: HTMLCanvasElement;

let createElement: ReturnType<typeof vi.fn>;

beforeEach(() => {

  context = createMockContext();

  temporaryCanvas = {

    width: 0,
    height: 0,

    getContext: vi.fn(() => context)

  } as unknown as HTMLCanvasElement;

  createElement = vi.fn(
    () => temporaryCanvas
  );

  vi.stubGlobal("document", {
    createElement
  });

});

afterEach(() => {

  vi.unstubAllGlobals();

});

describe("MosaicVision Scan Image Preparation", () => {

  it("preserves images within resolution limits", () => {

    const source = sourceCanvas();

    const result = prepareScanImage(
      source,
      getScanProfile("quick")
    );

    expect(result.canvas).toBe(source);
    expect(result.dimensions.resized).toBe(false);

  });

  it("avoids creating unnecessary canvases", () => {

    prepareScanImage(
      sourceCanvas(),
      getScanProfile("quick")
    );

    expect(createElement)
      .not.toHaveBeenCalled();

  });

  it("does not own the original canvas", () => {

    const result = prepareScanImage(
      sourceCanvas(),
      getScanProfile()
    );

    expect(result.ownsCanvas).toBe(false);

  });

  it("creates a temporary canvas for large images", () => {

    const source = sourceCanvas(4096, 2304);

    const result = prepareScanImage(
      source,
      getScanProfile("quick")
    );

    expect(createElement)
      .toHaveBeenCalledWith("canvas");

    expect(result.canvas).not.toBe(source);

    expect(result.ownsCanvas).toBe(true);

  });

  it("resizes large landscape images correctly", () => {

    const result = prepareScanImage(
      sourceCanvas(4096, 2304),
      getScanProfile("quick")
    );

    expect(result.canvas.width).toBe(1600);
    expect(result.canvas.height).toBe(900);

  });

  it("resizes large portrait images correctly", () => {

    const result = prepareScanImage(
      sourceCanvas(2304, 4096),
      getScanProfile("quick")
    );

    expect(result.canvas.width).toBe(900);
    expect(result.canvas.height).toBe(1600);

  });

  it("preserves original image dimensions", () => {

    const source = sourceCanvas(4096, 2304);

    prepareScanImage(
      source,
      getScanProfile("quick")
    );

    expect(source.width).toBe(4096);
    expect(source.height).toBe(2304);

  });

  it("records original image dimensions", () => {

    const result = prepareScanImage(
      sourceCanvas(4096, 2304),
      getScanProfile("quick")
    );

    expect(result.originalWidth).toBe(4096);
    expect(result.originalHeight).toBe(2304);

  });

  it("records the resized image dimensions", () => {

    const result = prepareScanImage(
      sourceCanvas(4096, 2304),
      getScanProfile("quick")
    );

    expect(result.dimensions.width).toBe(1600);
    expect(result.dimensions.height).toBe(900);
    expect(result.dimensions.resized).toBe(true);

  });

  it("uses a white background for transparent images", () => {

    prepareScanImage(
      sourceCanvas(4096, 2304),
      getScanProfile("quick")
    );

    expect(context.fillStyle).toBe("#ffffff");

    expect(context.fillRect)
      .toHaveBeenCalledWith(0, 0, 1600, 900);

  });

  it("enables high quality image smoothing", () => {

    prepareScanImage(
      sourceCanvas(4096, 2304),
      getScanProfile("quick")
    );

    expect(context.imageSmoothingEnabled)
      .toBe(true);

    expect(context.imageSmoothingQuality)
      .toBe("high");

  });

  it("draws the original image into the resized canvas", () => {

    const source = sourceCanvas(4096, 2304);

    prepareScanImage(
      source,
      getScanProfile("quick")
    );

    expect(context.drawImage)
      .toHaveBeenCalledWith(
        source, 0, 0, 1600, 900
      );

  });

  it("enforces the scan pixel budget", () => {

    const profile = getScanProfile("smart");

    const result = prepareScanImage(
      sourceCanvas(4000, 4000),
      profile
    );

    expect(
      result.canvas.width *
      result.canvas.height
    ).toBeLessThanOrEqual(
      profile.maxImagePixels
    );

  });

  it("releases temporary scan canvases", () => {

    const result = prepareScanImage(
      sourceCanvas(4096, 2304),
      getScanProfile("quick")
    );

    releaseScanImage(result);

    expect(result.canvas.width).toBe(0);
    expect(result.canvas.height).toBe(0);

  });

  it("never releases the original image canvas", () => {

    const source = sourceCanvas();

    const result = prepareScanImage(
      source,
      getScanProfile("quick")
    );

    releaseScanImage(result);

    expect(source.width).toBe(800);
    expect(source.height).toBe(600);

  });

  it("preserves the original after temporary canvas cleanup", () => {

    const source = sourceCanvas(4096, 2304);

    const result = prepareScanImage(
      source,
      getScanProfile("quick")
    );

    releaseScanImage(result);

    expect(source.width).toBe(4096);
    expect(source.height).toBe(2304);

  });

  it("supports repeated temporary canvas cleanup", () => {

    const result = prepareScanImage(
      sourceCanvas(4096, 2304),
      getScanProfile("quick")
    );

    releaseScanImage(result);
    releaseScanImage(result);

    expect(result.canvas.width).toBe(0);
    expect(result.canvas.height).toBe(0);

  });

  it("rejects invalid source image dimensions", () => {

    expect(() => prepareScanImage(
      sourceCanvas(0, 600),
      getScanProfile()
    )).toThrow();

    expect(createElement)
      .not.toHaveBeenCalled();

  });

  it("handles unavailable canvas contexts", () => {

    vi.mocked(temporaryCanvas.getContext)
      .mockReturnValue(null);

    expect(() => prepareScanImage(
      sourceCanvas(4096, 2304),
      getScanProfile("quick")
    )).toThrow(
      "Could not initialize scan image canvas."
    );

  });

  it("cleans up after canvas initialization failure", () => {

    vi.mocked(temporaryCanvas.getContext)
      .mockReturnValue(null);

    expect(() => prepareScanImage(
      sourceCanvas(4096, 2304),
      getScanProfile("quick")
    )).toThrow();

    expect(temporaryCanvas.width).toBe(0);
    expect(temporaryCanvas.height).toBe(0);

  });

  it("cleans up after image drawing failure", () => {

    context.drawImage.mockImplementation(() => {

      throw new Error("Image drawing failed");

    });

    expect(() => prepareScanImage(
      sourceCanvas(4096, 2304),
      getScanProfile("quick")
    )).toThrow("Image drawing failed");

    expect(temporaryCanvas.width).toBe(0);
    expect(temporaryCanvas.height).toBe(0);

  });

  it("preserves the source after processing failure", () => {

    const source = sourceCanvas(4096, 2304);

    context.drawImage.mockImplementation(() => {

      throw new Error("Image drawing failed");

    });

    expect(() => prepareScanImage(
      source,
      getScanProfile("quick")
    )).toThrow();

    expect(source.width).toBe(4096);
    expect(source.height).toBe(2304);

  });

});
