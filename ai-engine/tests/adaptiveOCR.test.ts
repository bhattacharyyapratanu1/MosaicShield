import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  extractAdaptiveOCR
} from "../src/adaptiveOCR";

import {
  extractImageText
} from "../src/ocr";

import {
  prepareScanImage,
  releaseScanImage
} from "../src/scanImage";

import {
  calculateScanDimensions
} from "../src/scanProfiles";

import {
  AnalysisProfiler
} from "../src/analysisProfiler";

vi.mock("../src/ocr", () => ({
  extractImageText: vi.fn()
}));

vi.mock("../src/scanImage", () => ({
  prepareScanImage: vi.fn(),
  releaseScanImage: vi.fn()
}));

class MockCanvas {

  constructor(
    public width: number,
    public height: number
  ) {}

}

function makeCanvas(
  width: number,
  height: number
): HTMLCanvasElement {

  return new MockCanvas(
    width,
    height
  ) as unknown as HTMLCanvasElement;

}

describe("Adaptive traditional OCR", () => {

  let source: HTMLCanvasElement;

  beforeEach(() => {

    vi.resetAllMocks();

    vi.stubGlobal(
      "HTMLCanvasElement",
      MockCanvas
    );

    source = makeCanvas(
      4096,
      2304
    );

    vi.mocked(prepareScanImage)
      .mockImplementation((canvas, profile) => {

        const dimensions =
          calculateScanDimensions(
            canvas.width,
            canvas.height,
            profile
          );

        return {

          canvas: dimensions.resized
            ? makeCanvas(
                dimensions.width,
                dimensions.height
              )
            : canvas,

          dimensions,

          originalWidth: canvas.width,

          originalHeight: canvas.height,

          ownsCanvas: dimensions.resized

        };

      });

    vi.mocked(releaseScanImage)
      .mockImplementation(prepared => {

        if (prepared.ownsCanvas) {

          prepared.canvas.width = 0;
          prepared.canvas.height = 0;

        }

      });

    vi.mocked(extractImageText)
      .mockResolvedValue({

        text: "DEMO TEXT",

        confidence: 0.9,

        words: [

          {
            text: "DEMO",
            confidence: 0.95,
            bounding_box: {
              x: 0.25,
              y: 0.3,
              width: 0.5,
              height: 0.25
            }
          }

        ]

      });

  });

  afterEach(() => {

    vi.unstubAllGlobals();

  });

  it("uses the smart profile by default", async () => {

    const result = await extractAdaptiveOCR({
      canvas: source
    });

    expect(result.profile).toBe("smart");

  });

  it("supports the quick profile", async () => {

    const result = await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(result.profile).toBe("quick");

    expect(result.scanWidth).toBe(1600);

    expect(result.scanHeight).toBe(900);

  });

  it("supports the smart profile", async () => {

    const result = await extractAdaptiveOCR({
      canvas: source,
      profile: "smart"
    });

    expect(result.scanWidth).toBe(2400);

    expect(result.scanHeight).toBe(1350);

  });

  it("supports the deep profile pixel limit", async () => {

    const result = await extractAdaptiveOCR({
      canvas: source,
      profile: "deep"
    });

    expect(result.profile).toBe("deep");

    expect(
      result.scanWidth * result.scanHeight
    ).toBeLessThanOrEqual(3000000);

  });

  it("preserves original image dimensions", async () => {

    const result = await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(result.originalWidth).toBe(4096);

    expect(result.originalHeight).toBe(2304);

    expect(source.width).toBe(4096);

    expect(source.height).toBe(2304);

  });

  it("reports when an image was resized", async () => {

    const result = await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(result.resized).toBe(true);

  });

  it("warns about potential small-text detection loss", async () => {

    const result = await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(result.warnings).toEqual([
      "Image resolution was reduced for traditional OCR. " +
      "Small or distant text may be missed."
    ]);

  });

  it("does not upscale small images", async () => {

    source = makeCanvas(800, 600);

    const result = await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(result.resized).toBe(false);

    expect(result.scanWidth).toBe(800);

    expect(result.scanHeight).toBe(600);

  });

  it("does not generate resize warnings for small images", async () => {

    source = makeCanvas(800, 600);

    const result = await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(result.warnings).toEqual([]);

  });

  it("passes resized dimensions into OCR", async () => {

    await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(extractImageText)
      .toHaveBeenCalledWith(

        expect.anything(),

        {
          width: 1600,
          height: 900
        },

        undefined

      );

  });

  it("passes the original canvas when resizing is unnecessary", async () => {

    source = makeCanvas(800, 600);

    await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(
      vi.mocked(extractImageText)
        .mock.calls[0]?.[0]
    ).toBe(source);

  });

  it("forwards the same performance profiler", async () => {

    const profiler = new AnalysisProfiler();

    await extractAdaptiveOCR({
      canvas: source,
      profile: "quick",
      profiler
    });

    expect(
      vi.mocked(extractImageText)
        .mock.calls[0]?.[2]
    ).toBe(profiler);

  });

  it("preserves recognized text and confidence", async () => {

    const result = await extractAdaptiveOCR({
      canvas: source
    });

    expect(result.result.text).toBe("DEMO TEXT");

    expect(result.result.confidence).toBe(0.9);

  });

  it("preserves normalized bounding boxes", async () => {

    const result = await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(
      result.result.words[0]?.bounding_box
    ).toEqual({

      x: 0.25,
      y: 0.3,
      width: 0.5,
      height: 0.25

    });

  });

  it("releases temporary canvases after successful OCR", async () => {

    await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(releaseScanImage)
      .toHaveBeenCalledOnce();

    const temporary =
      vi.mocked(extractImageText)
        .mock.calls[0]?.[0] as HTMLCanvasElement;

    expect(temporary).not.toBe(source);

    expect(temporary.width).toBe(0);

    expect(temporary.height).toBe(0);

  });

  it("releases temporary canvases after OCR failure", async () => {

    vi.mocked(extractImageText)
      .mockRejectedValue(
        new Error("OCR failed")
      );

    await expect(
      extractAdaptiveOCR({
        canvas: source,
        profile: "quick"
      })
    ).rejects.toThrow("OCR failed");

    expect(releaseScanImage)
      .toHaveBeenCalledOnce();

    expect(source.width).toBe(4096);

    expect(source.height).toBe(2304);

  });

  it("does not clear the original canvas", async () => {

    source = makeCanvas(800, 600);

    await extractAdaptiveOCR({
      canvas: source,
      profile: "quick"
    });

    expect(source.width).toBe(800);

    expect(source.height).toBe(600);

  });

  it("propagates image preparation failures", async () => {

    vi.mocked(prepareScanImage)
      .mockImplementation(() => {

        throw new Error(
          "Image preparation failed"
        );

      });

    await expect(
      extractAdaptiveOCR({
        canvas: source
      })
    ).rejects.toThrow(
      "Image preparation failed"
    );

    expect(extractImageText)
      .not.toHaveBeenCalled();

  });

  it("rejects invalid scan profiles", async () => {

    await expect(
      extractAdaptiveOCR({
        canvas: source,
        profile: "invalid" as "quick"
      })
    ).rejects.toThrow(
      "Invalid OCR scan profile."
    );

    expect(prepareScanImage)
      .not.toHaveBeenCalled();

  });

  it("rejects unsupported canvas environments and releases resources", async () => {

    vi.stubGlobal(
      "HTMLCanvasElement",
      undefined
    );

    await expect(
      extractAdaptiveOCR({
        canvas: source,
        profile: "quick"
      })
    ).rejects.toThrow(
      "Traditional OCR requires a browser canvas."
    );

    expect(releaseScanImage)
      .toHaveBeenCalledOnce();

    expect(extractImageText)
      .not.toHaveBeenCalled();

  });

});
