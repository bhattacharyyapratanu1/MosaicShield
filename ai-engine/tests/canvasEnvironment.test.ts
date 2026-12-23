import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  isDocumentEnvironment,
  supportsOffscreenCanvas,
  createOCRCanvas,
  getOCRCanvasContext,
  releaseOCRCanvas
} from "../src/canvasEnvironment";

import type {
  OCRCanvas
} from "../src/canvasEnvironment";

function mockCanvas(width = 0, height = 0) {

  return {
    width,
    height,
    getContext: vi.fn(() => ({ mock: true }))
  };

}

function mockBrowser() {

  const canvas = mockCanvas();

  const createElement = vi.fn(() => canvas);

  vi.stubGlobal("document", { createElement });

  return { canvas, createElement };

}

function mockWorker() {

  vi.stubGlobal("document", undefined);

  class MockOffscreenCanvas {

    constructor(
      public width: number,
      public height: number
    ) {}

    getContext() {
      return { mock: true };
    }

  }

  vi.stubGlobal(
    "OffscreenCanvas",
    MockOffscreenCanvas
  );

  return MockOffscreenCanvas;

}

afterEach(() => {

  vi.unstubAllGlobals();

});

describe("MosaicVision Shared Canvas Environment", () => {

  it("detects a browser document environment", () => {

    mockBrowser();

    expect(isDocumentEnvironment()).toBe(true);

  });

  it("detects the absence of a document", () => {

    vi.stubGlobal("document", undefined);

    expect(isDocumentEnvironment()).toBe(false);

  });

  it("rejects incomplete document environments", () => {

    vi.stubGlobal("document", {});

    expect(isDocumentEnvironment()).toBe(false);

  });

  it("detects OffscreenCanvas support", () => {

    mockWorker();

    expect(supportsOffscreenCanvas()).toBe(true);

  });

  it("detects missing OffscreenCanvas support", () => {

    vi.stubGlobal("OffscreenCanvas", undefined);

    expect(supportsOffscreenCanvas()).toBe(false);

  });

  it("creates a browser canvas", () => {

    const { canvas, createElement } = mockBrowser();

    const result = createOCRCanvas(800, 600);

    expect(createElement)
      .toHaveBeenCalledWith("canvas");

    expect(result).toBe(canvas);

    expect(result.width).toBe(800);
    expect(result.height).toBe(600);

  });

  it("creates an OffscreenCanvas in workers", () => {

    const MockOffscreenCanvas = mockWorker();

    const result = createOCRCanvas(640, 480);

    expect(result)
      .toBeInstanceOf(MockOffscreenCanvas);

    expect(result.width).toBe(640);
    expect(result.height).toBe(480);

  });

  it("prefers browser canvas when both are available", () => {

    mockWorker();

    const { canvas } = mockBrowser();

    expect(createOCRCanvas(800, 600))
      .toBe(canvas);

  });

  it("rejects unsupported canvas environments", () => {

    vi.stubGlobal("document", undefined);
    vi.stubGlobal("OffscreenCanvas", undefined);

    expect(() => createOCRCanvas(800, 600))
      .toThrow(
        "No supported OCR canvas environment"
      );

  });

  it.each([
    [0, 600],
    [800, 0],
    [-1, 600],
    [800, -1],
    [NaN, 600],
    [800, Infinity],
    [10.5, 600],
    [800, 10.5],
    [Number.MAX_SAFE_INTEGER + 1, 600]
  ])(
    "rejects invalid dimensions %s x %s",
    (width, height) => {

      expect(() => createOCRCanvas(width, height))
        .toThrow("Invalid OCR canvas dimensions");

    }
  );

  it("retrieves a browser canvas context", () => {

    const { canvas } = mockBrowser();

    const result = getOCRCanvasContext(
      canvas as unknown as OCRCanvas
    );

    expect(canvas.getContext)
      .toHaveBeenCalledWith("2d");

    expect(result).toEqual({ mock: true });

  });

  it("retrieves a worker canvas context", () => {

    mockWorker();

    const canvas = createOCRCanvas(640, 480);

    expect(getOCRCanvasContext(canvas))
      .toEqual({ mock: true });

  });

  it("rejects unavailable canvas contexts", () => {

    const canvas = {
      width: 800,
      height: 600,
      getContext: vi.fn(() => null)
    } as unknown as OCRCanvas;

    expect(() => getOCRCanvasContext(canvas))
      .toThrow(
        "Could not initialize OCR canvas context"
      );

  });

  it("releases browser canvas dimensions", () => {

    mockBrowser();

    const canvas = createOCRCanvas(800, 600);

    releaseOCRCanvas(canvas);

    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);

  });

  it("releases worker canvas dimensions", () => {

    mockWorker();

    const canvas = createOCRCanvas(640, 480);

    releaseOCRCanvas(canvas);

    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);

  });

  it("supports repeated canvas cleanup", () => {

    mockWorker();

    const canvas = createOCRCanvas(640, 480);

    releaseOCRCanvas(canvas);
    releaseOCRCanvas(canvas);

    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);

  });

});
