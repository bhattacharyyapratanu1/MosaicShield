import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  extractOptimizedText
} from "../src/optimizedOCR";

import {
  extractMultiAngleText
} from "../src/multiAngleOCR";

import type {
  MultiAngleOCRResult,
  MultiAngleTextRegion
} from "../src/multiAngleOCR";

import type {
  NeuralOCRConfig
} from "../src/neuralOCR";

vi.mock("../src/multiAngleOCR", () => ({
  extractMultiAngleText: vi.fn()
}));

const config: NeuralOCRConfig = {

  wasmPath: "/wasm/",
  detectionPath: "/models/detection.onnx",
  recognitionPath: "/models/recognition.onnx",
  dictionaryPath: "/models/dictionary.txt"

};

function sourceCanvas(
  width = 800,
  height = 600
): HTMLCanvasElement {

  return {
    width,
    height
  } as HTMLCanvasElement;

}

function textRegion(
  text = "DEMO SCHOOL",
  confidence = 0.95,
  angleDegrees = 0,
  x = 0.1
): MultiAngleTextRegion {

  return {

    text,
    confidence,
    angleDegrees,

    bounding_box: {

      x,
      y: 0.2,
      width: 0.3,
      height: 0.1

    }

  };

}

function scanResult(
  overrides: Partial<MultiAngleOCRResult> = {}
): MultiAngleOCRResult {

  return {

    status: "success",

    regions: [textRegion()],

    attemptedAngles: [0],
    successfulAngles: [0],
    failedAngles: [],

    warnings: [],
    processingTimeMs: 100,

    ...overrides

  };

}

let temporaryCanvas: HTMLCanvasElement;

const scan = vi.mocked(extractMultiAngleText);

beforeEach(() => {

  vi.resetAllMocks();

  temporaryCanvas = {

    width: 0,
    height: 0,

    getContext: vi.fn(() => ({

      fillStyle: "",
      imageSmoothingEnabled: false,
      imageSmoothingQuality: "low",

      fillRect: vi.fn(),
      drawImage: vi.fn()

    }))

  } as unknown as HTMLCanvasElement;

  vi.stubGlobal("document", {

    createElement: vi.fn(
      () => temporaryCanvas
    )

  });

  scan.mockResolvedValue(scanResult());

});

afterEach(() => {

  vi.unstubAllGlobals();

});

describe("MosaicVision Optimized OCR Pipeline", () => {

  it("uses smart scanning by default", async () => {

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.profile).toBe("smart");

  });

  it("passes quick scan angles", async () => {

    await extractOptimizedText(
      sourceCanvas(),
      config,
      { profile: "quick" }
    );

    expect(scan.mock.calls[0]?.[2]?.angles)
      .toEqual([0]);

  });

  it("passes smart scan angles", async () => {

    await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(scan.mock.calls[0]?.[2]?.angles)
      .toEqual([0, -30, 30]);

  });

  it("passes deep scan angles", async () => {

    await extractOptimizedText(
      sourceCanvas(),
      config,
      { profile: "deep" }
    );

    expect(scan.mock.calls[0]?.[2]?.angles)
      .toEqual([0, -30, 30, -90, 90, 180]);

  });

  it("passes resolution limits to multi-angle OCR", async () => {

    await extractOptimizedText(
      sourceCanvas(),
      config,
      { profile: "quick" }
    );

    expect(
      scan.mock.calls[0]?.[2]?.profile
        ?.maxImageDimension
    ).toBe(1600);

  });

  it("preserves small images", async () => {

    const source = sourceCanvas();

    const result = await extractOptimizedText(
      source,
      config
    );

    expect(scan.mock.calls[0]?.[0])
      .toBe(source);

    expect(result.resized).toBe(false);

  });

  it("resizes large images before OCR", async () => {

    scan.mockImplementation(async canvas => {

      expect(canvas.width).toBe(1600);
      expect(canvas.height).toBe(900);

      return scanResult();

    });

    const result = await extractOptimizedText(
      sourceCanvas(4096, 2304),
      config,
      { profile: "quick" }
    );

    expect(result.resized).toBe(true);

  });

  it("records original image dimensions", async () => {

    const result = await extractOptimizedText(
      sourceCanvas(4096, 2304),
      config
    );

    expect(result.originalWidth).toBe(4096);
    expect(result.originalHeight).toBe(2304);

  });

  it("records optimized scan dimensions", async () => {

    const result = await extractOptimizedText(
      sourceCanvas(4096, 2304),
      config,
      { profile: "quick" }
    );

    expect(result.scanWidth).toBe(1600);
    expect(result.scanHeight).toBe(900);

  });

  it("warns about reduced resolution", async () => {

    const result = await extractOptimizedText(
      sourceCanvas(4096, 2304),
      config,
      { profile: "quick" }
    );

    expect(result.warnings.join(" "))
      .toContain("Small or distant text may be missed");

  });

  it("does not add resizing warnings for small images", async () => {

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.warnings).toEqual([]);

  });

  it("removes duplicate text regions", async () => {

    scan.mockResolvedValue(scanResult({

      regions: [

        textRegion("DEMO SCHOOL", 0.95, 0),
        textRegion("DEMO SCHOOL", 0.85, 30)

      ]

    }));

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.regions).toHaveLength(1);

    expect(result.duplicatesRemoved).toBe(1);

  });

  it("retains the highest confidence duplicate", async () => {

    scan.mockResolvedValue(scanResult({

      regions: [

        textRegion("DEMO SCHOOL", 0.75, 0),
        textRegion("DEMO SCHOOL", 0.98, 30)

      ]

    }));

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.regions[0]?.confidence)
      .toBe(0.98);

  });

  it("preserves identical text at different locations", async () => {

    scan.mockResolvedValue(scanResult({

      regions: [

        textRegion("DEMO SCHOOL", 0.95, 0, 0.1),
        textRegion("DEMO SCHOOL", 0.95, 0, 0.6)

      ]

    }));

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.regions).toHaveLength(2);

  });

  it("preserves different overlapping text", async () => {

    scan.mockResolvedValue(scanResult({

      regions: [

        textRegion("DEMO SCHOOL"),
        textRegion("DEMO COLLEGE")

      ]

    }));

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.regions).toHaveLength(2);

  });

  it("records the raw region count", async () => {

    scan.mockResolvedValue(scanResult({

      regions: [
        textRegion(),
        textRegion()
      ]

    }));

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.rawRegionCount).toBe(2);
    expect(result.regions).toHaveLength(1);

  });

  it("handles empty OCR results", async () => {

    scan.mockResolvedValue(scanResult({

      regions: []

    }));

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.regions).toEqual([]);
    expect(result.rawRegionCount).toBe(0);
    expect(result.duplicatesRemoved).toBe(0);

  });

  it("preserves partial scan status", async () => {

    scan.mockResolvedValue(scanResult({

      status: "partial",
      failedAngles: [30],
      warnings: ["An OCR angle failed."]

    }));

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.status).toBe("partial");

    expect(result.failedAngles).toEqual([30]);

    expect(result.warnings)
      .toContain("An OCR angle failed.");

  });

  it("preserves error status", async () => {

    scan.mockResolvedValue(scanResult({

      status: "error",
      regions: [],
      successfulAngles: [],
      failedAngles: [0]

    }));

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.status).toBe("error");

  });

  it("preserves cancellation status", async () => {

    scan.mockResolvedValue(scanResult({

      status: "cancelled",
      regions: []

    }));

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(result.status).toBe("cancelled");

  });

  it("forwards the cancellation signal", async () => {

    const controller = new AbortController();

    await extractOptimizedText(
      sourceCanvas(),
      config,
      { signal: controller.signal }
    );

    expect(scan.mock.calls[0]?.[2]?.signal)
      .toBe(controller.signal);

  });

  it("forwards the progress callback", async () => {

    const onProgress = vi.fn();

    await extractOptimizedText(
      sourceCanvas(),
      config,
      { onProgress }
    );

    expect(scan.mock.calls[0]?.[2]?.onProgress)
      .toBe(onProgress);

  });

  it("cleans up temporary canvases after scanning", async () => {

    await extractOptimizedText(
      sourceCanvas(4096, 2304),
      config
    );

    expect(temporaryCanvas.width).toBe(0);
    expect(temporaryCanvas.height).toBe(0);

  });

  it("preserves the original canvas after scanning", async () => {

    const source = sourceCanvas(4096, 2304);

    await extractOptimizedText(
      source,
      config
    );

    expect(source.width).toBe(4096);
    expect(source.height).toBe(2304);

  });

  it("cleans up temporary canvases after OCR failure", async () => {

    scan.mockRejectedValue(
      new Error("OCR processing failed")
    );

    await expect(extractOptimizedText(
      sourceCanvas(4096, 2304),
      config
    )).rejects.toThrow("OCR processing failed");

    expect(temporaryCanvas.width).toBe(0);
    expect(temporaryCanvas.height).toBe(0);

  });

  it("records total processing time", async () => {

    const result = await extractOptimizedText(
      sourceCanvas(),
      config
    );

    expect(Number.isFinite(
      result.processingTimeMs
    )).toBe(true);

    expect(result.processingTimeMs)
      .toBeGreaterThanOrEqual(0);

  });

});
