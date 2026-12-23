import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  extractMultiAngleText,
  DEFAULT_OCR_ANGLES
} from "../src/multiAngleOCR";

import {
  createRotationGeometry
} from "../src/rotationGeometry";

const mocks = vi.hoisted(() => ({
  extract: vi.fn(),
  rotate: vi.fn()
}));

vi.mock("../src/neuralOCR", () => ({
  extractNeuralText: mocks.extract
}));

vi.mock("../src/rotatedImage", () => ({
  createRotatedImage: mocks.rotate
}));

const config = {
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

function validResult() {

  return {
    regions: [
      {
        text: "DEMO SCHOOL",
        confidence: 0.95,
        bounding_box: {
          x: 0.2,
          y: 0.3,
          width: 0.4,
          height: 0.2
        }
      }
    ],
    rawRegionCount: 1,
    skippedRegionCount: 0,
    processingTimeMs: 10
  };

}

beforeEach(() => {

  vi.resetAllMocks();

  mocks.extract.mockImplementation(
    async () => validResult()
  );

  mocks.rotate.mockImplementation(
    (source: HTMLCanvasElement, angle: number) => {

      const geometry = createRotationGeometry(
        source.width,
        source.height,
        angle
      );

      return {
        geometry,
        canvas: sourceCanvas(
          geometry.rotatedWidth,
          geometry.rotatedHeight
        )
      };

    }
  );

});

describe("MosaicVision Multi-Angle OCR Pipeline", () => {

  it("provides six default scanning angles", () => {

    expect(DEFAULT_OCR_ANGLES)
      .toEqual([0, -30, 30, -90, 90, 180]);

  });

  it("scans all default orientations", async () => {

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config
    );

    expect(result.status).toBe("success");

    expect(result.successfulAngles)
      .toEqual(DEFAULT_OCR_ANGLES);

    expect(mocks.extract)
      .toHaveBeenCalledTimes(6);

  });

  it("supports a single orientation", async () => {

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0] }
    );

    expect(result.regions).toHaveLength(1);
    expect(result.successfulAngles).toEqual([0]);

  });

  it("supports custom scanning angles", async () => {

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0, 15, -15] }
    );

    expect(result.successfulAngles)
      .toEqual([0, 15, -15]);

  });

  it("normalizes equivalent rotation angles", async () => {

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [360, 330, 450] }
    );

    expect(result.successfulAngles)
      .toEqual([0, -30, 90]);

  });

  it("removes duplicate scanning angles", async () => {

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0, 360, 90, 450] }
    );

    expect(result.successfulAngles)
      .toEqual([0, 90]);

    expect(mocks.extract)
      .toHaveBeenCalledTimes(2);

  });

  it("does not rotate the original orientation", async () => {

    const source = sourceCanvas();

    await extractMultiAngleText(
      source,
      config,
      { angles: [0] }
    );

    expect(mocks.rotate).not.toHaveBeenCalled();

    expect(mocks.extract)
      .toHaveBeenCalledWith(source, config);

  });

  it("rotates nonzero orientations", async () => {

    const source = sourceCanvas();

    await extractMultiAngleText(
      source,
      config,
      { angles: [30] }
    );

    expect(mocks.rotate)
      .toHaveBeenCalledWith(source, 30);

  });

  it("preserves original orientation coordinates", async () => {

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0] }
    );

    expect(result.regions[0]?.bounding_box)
      .toEqual(validResult().regions[0]?.bounding_box);

  });

  it("restores rotated coordinates", async () => {

    mocks.extract.mockResolvedValueOnce({
      ...validResult(),
      regions: [
        {
          text: "DEMO SCHOOL",
          confidence: 0.95,
          bounding_box: {
            x: 0.5,
            y: 0.2,
            width: 0.2,
            height: 0.4
          }
        }
      ]
    });

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [90] }
    );

    const box = result.regions[0]?.bounding_box;

    expect(box?.x).toBeCloseTo(0.2);
    expect(box?.y).toBeCloseTo(0.3);
    expect(box?.width).toBeCloseTo(0.4);
    expect(box?.height).toBeCloseTo(0.2);

  });

  it("records the detection orientation", async () => {

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0, 30] }
    );

    expect(result.regions.map(
      region => region.angleDegrees
    )).toEqual([0, 30]);

  });

  it("preserves recognized text and confidence", async () => {

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [30] }
    );

    expect(result.regions[0]?.text)
      .toBe("DEMO SCHOOL");

    expect(result.regions[0]?.confidence)
      .toBe(0.95);

  });

  it("preserves the original canvas dimensions", async () => {

    const source = sourceCanvas();

    await extractMultiAngleText(
      source,
      config
    );

    expect(source.width).toBe(800);
    expect(source.height).toBe(600);

  });

  it("clears temporary rotated canvases", async () => {

    const temporary = sourceCanvas(600, 800);

    mocks.rotate.mockReturnValueOnce({
      canvas: temporary,
      geometry: createRotationGeometry(
        800, 600, 90
      )
    });

    await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [90] }
    );

    expect(temporary.width).toBe(0);
    expect(temporary.height).toBe(0);

  });

  it("clears temporary canvases after inference failure", async () => {

    const temporary = sourceCanvas(600, 800);

    mocks.rotate.mockReturnValueOnce({
      canvas: temporary,
      geometry: createRotationGeometry(
        800, 600, 90
      )
    });

    mocks.extract.mockRejectedValueOnce(
      new Error("Inference failed")
    );

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [90] }
    );

    expect(result.status).toBe("error");
    expect(temporary.width).toBe(0);
    expect(temporary.height).toBe(0);

  });

  it("continues after an individual scan fails", async () => {

    mocks.extract.mockRejectedValueOnce(
      new Error("Inference failed")
    );

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0, 30] }
    );

    expect(result.status).toBe("partial");
    expect(result.failedAngles).toEqual([0]);
    expect(result.successfulAngles).toEqual([30]);
    expect(result.regions).toHaveLength(1);

  });

  it("reports an error when all scans fail", async () => {

    mocks.extract.mockRejectedValue(
      new Error("Inference failed")
    );

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0, 30] }
    );

    expect(result.status).toBe("error");
    expect(result.failedAngles).toEqual([0, 30]);
    expect(result.warnings).toHaveLength(2);

  });

  it("reports scanning progress", async () => {

    const onProgress = vi.fn();

    await extractMultiAngleText(
      sourceCanvas(),
      config,
      {
        angles: [0, 30, -30],
        onProgress
      }
    );

    expect(onProgress)
      .toHaveBeenNthCalledWith(1, 1, 3, 0);

    expect(onProgress)
      .toHaveBeenNthCalledWith(2, 2, 3, 30);

    expect(onProgress)
      .toHaveBeenNthCalledWith(3, 3, 3, -30);

  });

  it("supports cancellation before scanning", async () => {

    const controller = new AbortController();

    controller.abort();

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { signal: controller.signal }
    );

    expect(result.status).toBe("cancelled");
    expect(result.attemptedAngles).toEqual([]);
    expect(mocks.extract).not.toHaveBeenCalled();

  });

  it("supports cancellation between scans", async () => {

    const controller = new AbortController();

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      {
        angles: [0, 30, -30],
        signal: controller.signal,
        onProgress: () => controller.abort()
      }
    );

    expect(result.status).toBe("cancelled");
    expect(result.attemptedAngles).toEqual([0]);
    expect(result.regions).toHaveLength(1);

  });

  it("rejects invalid source dimensions", async () => {

    await expect(extractMultiAngleText(
      sourceCanvas(0, 600),
      config
    )).rejects.toThrow(
      "Invalid source image dimensions"
    );

  });

  it("rejects empty angle configurations", async () => {

    await expect(extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [] }
    )).rejects.toThrow(
      "Invalid OCR scanning angles"
    );

  });

  it("rejects nonfinite scanning angles", async () => {

    await expect(extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0, NaN] }
    )).rejects.toThrow(
      "Invalid OCR scanning angles"
    );

  });

  it("rejects more than six requested angles", async () => {

    await expect(extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0, 10, 20, 30, 40, 50, 60] }
    )).rejects.toThrow(
      "Invalid OCR scanning angles"
    );

  });

  it("reports processing duration", async () => {

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0] }
    );

    expect(result.processingTimeMs)
      .toBeGreaterThanOrEqual(0);

  });

  it("handles images without recognized text", async () => {

    mocks.extract.mockResolvedValue({
      ...validResult(),
      regions: [],
      rawRegionCount: 0
    });

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [0, 30] }
    );

    expect(result.status).toBe("success");
    expect(result.regions).toEqual([]);

  });

});

describe("MosaicVision Multi-Angle Polygon Restoration", () => {

  const originalPolygon = [
    { x: 0.2, y: 0.3 },
    { x: 0.6, y: 0.3 },
    { x: 0.6, y: 0.4 },
    { x: 0.2, y: 0.4 }
  ];

  function polygonResult(angle: number) {

    const geometry = createRotationGeometry(
      800, 600, angle
    );

    const polygon = originalPolygon.map(point => {

      const x = point.x * 800 - 400;
      const y = point.y * 600 - 300;

      return {
        x: (
          x * geometry.cos -
          y * geometry.sin +
          geometry.rotatedWidth / 2
        ) / geometry.rotatedWidth,

        y: (
          x * geometry.sin +
          y * geometry.cos +
          geometry.rotatedHeight / 2
        ) / geometry.rotatedHeight
      };

    });

    const xs = polygon.map(point => point.x);
    const ys = polygon.map(point => point.y);

    const left = Math.min(...xs);
    const top = Math.min(...ys);

    return {
      ...validResult(),
      regions: [
        {
          text: "DEMO SCHOOL",
          confidence: 0.95,
          bounding_box: {
            x: left,
            y: top,
            width: Math.max(...xs) - left,
            height: Math.max(...ys) - top
          },
          polygons: [polygon]
        }
      ]
    };

  }

  it.each([0, -30, 30, -90, 90, 180])(
    "restores polygon coordinates at %s degrees",
    async angle => {

      mocks.extract.mockResolvedValueOnce(
        polygonResult(angle)
      );

      const result = await extractMultiAngleText(
        sourceCanvas(),
        config,
        { angles: [angle] }
      );

      expect(result.status).toBe("success");
      expect(result.regions).toHaveLength(1);

      const polygon =
        result.regions[0]?.polygons?.[0];

      expect(polygon).toHaveLength(4);

      polygon!.forEach((point, index) => {

        expect(point.x).toBeCloseTo(
          originalPolygon[index]!.x, 8
        );

        expect(point.y).toBeCloseTo(
          originalPolygon[index]!.y, 8
        );

      });

    }
  );

  it("calculates a tight restored bounding box", async () => {

    mocks.extract.mockResolvedValueOnce(
      polygonResult(30)
    );

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [30] }
    );

    const box = result.regions[0]?.bounding_box;

    expect(box?.x).toBeCloseTo(0.2, 8);
    expect(box?.y).toBeCloseTo(0.3, 8);
    expect(box?.width).toBeCloseTo(0.4, 8);
    expect(box?.height).toBeCloseTo(0.1, 8);

  });

  it("preserves multiple polygons in a merged region", async () => {

    const input = polygonResult(30);

    const polygon =
      input.regions[0]!.polygons[0]!;

    input.regions[0]!.polygons.push(
      polygon.map(point => ({ ...point }))
    );

    mocks.extract.mockResolvedValueOnce(input);

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [30] }
    );

    expect(result.regions[0]?.polygons)
      .toHaveLength(2);

  });

  it("supports legacy regions without polygons", async () => {

    mocks.extract.mockResolvedValueOnce(
      validResult()
    );

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [30] }
    );

    expect(result.status).toBe("success");
    expect(result.regions).toHaveLength(1);
    expect(result.regions[0]?.polygons)
      .toBeUndefined();

  });

  it("falls back when polygon geometry is invalid", async () => {

    const input = polygonResult(30);

    input.regions[0]!.polygons = [[
      { x: NaN, y: 0.2 },
      { x: 0.4, y: 0.2 },
      { x: 0.4, y: 0.4 },
      { x: 0.2, y: 0.4 }
    ]];

    mocks.extract.mockResolvedValueOnce(input);

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [30] }
    );

    expect(result.status).toBe("success");
    expect(result.regions).toHaveLength(1);
    expect(result.regions[0]?.polygons)
      .toBeUndefined();

  });

  it("falls back when merged polygon geometry is incomplete", async () => {

    const input = polygonResult(30);

    input.regions[0]!.polygons.push([
      { x: 0.1, y: 0.1 },
      { x: 0.1, y: 0.1 },
      { x: 0.1, y: 0.1 },
      { x: 0.1, y: 0.1 }
    ]);

    mocks.extract.mockResolvedValueOnce(input);

    const result = await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [30] }
    );

    expect(result.regions).toHaveLength(1);
    expect(result.regions[0]?.polygons)
      .toBeUndefined();

  });

  it("does not mutate original OCR polygon data", async () => {

    const input = polygonResult(30);
    const original = structuredClone(input);

    mocks.extract.mockResolvedValueOnce(input);

    await extractMultiAngleText(
      sourceCanvas(),
      config,
      { angles: [30] }
    );

    expect(input).toEqual(original);

  });

});
