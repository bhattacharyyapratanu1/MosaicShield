import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

const mocks = vi.hoisted(() => ({
  registerBackend: vi.fn(),
  create: vi.fn(),
  detect: vi.fn(),
  wasm: {
    numThreads: 0,
    wasmPaths: ""
  }
}));

vi.mock("@gutenye/ocr-common", () => ({
  default: {
    create: mocks.create
  }
}));

vi.mock("../src/ocrBackend/registerBackend", () => ({
  registerMosaicOCRBackend: mocks.registerBackend
}));
vi.mock("onnxruntime-web", () => ({
  env: {
    wasm: mocks.wasm
  }
}));

const config = {
  wasmPath: "/wasm/",
  detectionPath: "/models/detection.onnx",
  recognitionPath: "/models/recognition.onnx",
  dictionaryPath: "/models/dictionary.txt"
};

function createCanvas(
  width = 800,
  height = 600
): HTMLCanvasElement {

  return {
    width,
    height,
    getContext: vi.fn(() => ({
      getImageData: vi.fn(() => ({
        width,
        height,
        data: new Uint8ClampedArray(
          width * height * 4
        )
      }))
    }))
  } as unknown as HTMLCanvasElement;

}

function validOutput() {

  return {
    resizedImageWidth: 832,
    resizedImageHeight: 640,
    texts: [
      {
        text: "DEMO SCHOOL",
        mean: 0.95,
        box: [
          [83.2, 64],
          [416, 64],
          [416, 128],
          [83.2, 128]
        ]
      }
    ]
  };

}

beforeEach(() => {

  vi.resetModules();
  vi.resetAllMocks();

  vi.stubGlobal("location", {
      href: "http://127.0.0.1:5173/",
      origin: "http://127.0.0.1:5173"
    });

  mocks.registerBackend.mockResolvedValue(undefined);

  mocks.create.mockResolvedValue({
    detect: mocks.detect
  });

  mocks.detect.mockResolvedValue(
    validOutput()
  );

});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MosaicVision Neural OCR Adapter", () => {

  it("initializes the neural OCR engine", async () => {

    const { initializeNeuralOCR } =
      await import("../src/neuralOCR");

    const engine =
      await initializeNeuralOCR(config);

    expect(engine).toBeDefined();
    expect(mocks.create).toHaveBeenCalledOnce();

  });

  it("reuses the initialized engine", async () => {

    const { initializeNeuralOCR } =
      await import("../src/neuralOCR");

    const first =
      await initializeNeuralOCR(config);

    const second =
      await initializeNeuralOCR(config);

    expect(first).toBe(second);
    expect(mocks.create).toHaveBeenCalledOnce();

  });

  it("shares concurrent initialization", async () => {

    const { initializeNeuralOCR } =
      await import("../src/neuralOCR");

    await Promise.all([
      initializeNeuralOCR(config),
      initializeNeuralOCR(config)
    ]);

    expect(mocks.create).toHaveBeenCalledOnce();

  });

  it("uses single-threaded WASM", async () => {

    const { initializeNeuralOCR } =
      await import("../src/neuralOCR");

    await initializeNeuralOCR(config);

    expect(mocks.wasm.numThreads).toBe(1);

    expect(mocks.wasm.wasmPaths)
      .toBe("http://127.0.0.1:5173/wasm/");

  });

  it("rejects external model assets", async () => {

    const { initializeNeuralOCR } =
      await import("../src/neuralOCR");

    await expect(initializeNeuralOCR({
      ...config,
      detectionPath:
        "https://example.com/model.onnx"
    })).rejects.toThrow(
      "local application origin"
    );

    expect(mocks.create).not.toHaveBeenCalled();

  });

  it("rejects external WASM assets", async () => {

    const { initializeNeuralOCR } =
      await import("../src/neuralOCR");

    await expect(initializeNeuralOCR({
      ...config,
      wasmPath: "https://example.com/wasm/"
    })).rejects.toThrow(
      "local application origin"
    );

  });

  it("rejects configuration changes", async () => {

    const { initializeNeuralOCR } =
      await import("../src/neuralOCR");

    await initializeNeuralOCR(config);

    await expect(initializeNeuralOCR({
      ...config,
      dictionaryPath: "/different.txt"
    })).rejects.toThrow(
      "configuration cannot change"
    );

  });

  it("recovers after initialization failure", async () => {

    const { initializeNeuralOCR } =
      await import("../src/neuralOCR");

    mocks.create.mockRejectedValueOnce(
      new Error("Model initialization failed")
    );

    await expect(initializeNeuralOCR(config))
      .rejects.toThrow("Model initialization failed");

    await expect(initializeNeuralOCR(config))
      .resolves.toBeDefined();

    expect(mocks.create).toHaveBeenCalledTimes(2);

  });

  it("extracts text from canvas pixels", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    const result = await extractNeuralText(
      createCanvas(),
      config
    );

    expect(result.regions).toHaveLength(1);

    expect(result.regions[0]?.text)
      .toBe("DEMO SCHOOL");

    expect(result.rawRegionCount).toBe(1);

  });

  it("passes raw image pixels to the OCR engine", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    await extractNeuralText(
      createCanvas(),
      config
    );

    expect(mocks.detect).toHaveBeenCalledWith({
      width: 800,
      height: 600,
      data: expect.any(Uint8ClampedArray)
    });

  });

  it("normalizes coordinates using resized dimensions", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    const result = await extractNeuralText(
      createCanvas(),
      config
    );

    const box = result.regions[0]?.bounding_box;

    expect(box?.x).toBeCloseTo(0.1);
    expect(box?.y).toBeCloseTo(0.1);
    expect(box?.width).toBeCloseTo(0.4);
    expect(box?.height).toBeCloseTo(0.1);

  });

  it("preserves OCR confidence", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    const result = await extractNeuralText(
      createCanvas(),
      config
    );

    expect(result.regions[0]?.confidence)
      .toBe(0.95);

  });

  it("reports processing duration", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    const result = await extractNeuralText(
      createCanvas(),
      config
    );

    expect(result.processingTimeMs)
      .toBeGreaterThanOrEqual(0);

  });

  it("skips regions without bounding polygons", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    mocks.detect.mockResolvedValueOnce({
      resizedImageWidth: 800,
      resizedImageHeight: 600,
      texts: [
        {
          text: "INVALID REGION",
          mean: 0.9
        }
      ]
    });

    const result = await extractNeuralText(
      createCanvas(),
      config
    );

    expect(result.regions).toHaveLength(0);
    expect(result.rawRegionCount).toBe(1);
    expect(result.skippedRegionCount).toBe(1);

  });

  it("handles images without recognized text", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    mocks.detect.mockResolvedValueOnce({
      resizedImageWidth: 800,
      resizedImageHeight: 600,
      texts: []
    });

    const result = await extractNeuralText(
      createCanvas(),
      config
    );

    expect(result.regions).toEqual([]);
    expect(result.rawRegionCount).toBe(0);

  });

  it("rejects invalid source dimensions", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    await expect(extractNeuralText(
      createCanvas(0, 600),
      config
    )).rejects.toThrow(
      "Invalid neural OCR image dimensions"
    );

  });

  it("handles unavailable canvas contexts", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    const canvas = {
      width: 800,
      height: 600,
      getContext: () => null
    } as unknown as HTMLCanvasElement;

    await expect(extractNeuralText(
      canvas,
      config
    )).rejects.toThrow(
      "Could not access neural OCR image pixels"
    );

  });

  it("rejects invalid OCR output dimensions", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    mocks.detect.mockResolvedValueOnce({
      resizedImageWidth: 0,
      resizedImageHeight: 600,
      texts: []
    });

    await expect(extractNeuralText(
      createCanvas(),
      config
    )).rejects.toThrow(
      "Invalid neural OCR output"
    );

  });

  it("continues scanning after inference failure", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    mocks.detect.mockRejectedValueOnce(
      new Error("Inference failed")
    );

    await expect(extractNeuralText(
      createCanvas(),
      config
    )).rejects.toThrow("Inference failed");

    const result = await extractNeuralText(
      createCanvas(),
      config
    );

    expect(result.regions).toHaveLength(1);

  });

  it("processes concurrent requests sequentially", async () => {

    const { extractNeuralText } =
      await import("../src/neuralOCR");

    let active = 0;
    let maximumActive = 0;

    mocks.detect.mockImplementation(async () => {

      active++;

      maximumActive = Math.max(
        maximumActive,
        active
      );

      await new Promise(resolve =>
        setTimeout(resolve, 10)
      );

      active--;

      return validOutput();

    });

    await Promise.all([
      extractNeuralText(createCanvas(), config),
      extractNeuralText(createCanvas(), config),
      extractNeuralText(createCanvas(), config)
    ]);

    expect(maximumActive).toBe(1);

    expect(mocks.detect)
      .toHaveBeenCalledTimes(3);

    expect(mocks.create)
      .toHaveBeenCalledOnce();

  });

});
