import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

const mocks = vi.hoisted(() => ({
  extractOptimizedText: vi.fn()
}));

vi.mock("../src/optimizedOCR", () => ({
  extractOptimizedText: mocks.extractOptimizedText
}));

const config = {
  wasmPath: "/wasm/",
  detectionPath: "/models/detection.onnx",
  recognitionPath: "/models/recognition.onnx",
  dictionaryPath: "/models/dictionary.txt"
};

const result = {
  status: "success",
  regions: [],
  attemptedAngles: [0],
  successfulAngles: [0],
  failedAngles: [],
  warnings: [],
  processingTimeMs: 100,
  profile: "quick",
  originalWidth: 800,
  originalHeight: 600,
  scanWidth: 800,
  scanHeight: 600,
  resized: false,
  rawRegionCount: 0,
  duplicatesRemoved: 0
};

class MockImageBitmap {

  close = vi.fn();

  constructor(
    public width = 800,
    public height = 600
  ) {}

}

class MockOffscreenCanvas {

  static instances: MockOffscreenCanvas[] = [];

  context = {
    fillStyle: "",
    fillRect: vi.fn(),
    drawImage: vi.fn()
  };

  getContext = vi.fn(() => this.context);

  constructor(
    public width: number,
    public height: number
  ) {

    MockOffscreenCanvas.instances.push(this);

  }

}

let listener:
  (event: MessageEvent<unknown>) => void;

const postMessage = vi.fn();

function dispatch(data: unknown): void {

  listener({ data } as MessageEvent<unknown>);

}

function scanRequest(
  requestId = "scan-1",
  image = new MockImageBitmap()
) {

  return {
    type: "scan",
    requestId,
    image,
    config,
    profile: "quick"
  };

}

async function settle(): Promise<void> {

  await Promise.resolve();
  await Promise.resolve();

}

beforeEach(async () => {

  vi.resetModules();
  vi.resetAllMocks();

  MockOffscreenCanvas.instances = [];

  mocks.extractOptimizedText
    .mockResolvedValue(result);

  vi.stubGlobal(
    "ImageBitmap",
    MockImageBitmap
  );

  vi.stubGlobal(
    "OffscreenCanvas",
    MockOffscreenCanvas
  );

  vi.stubGlobal(
    "postMessage",
    postMessage
  );

  vi.stubGlobal(
    "addEventListener",
    (
      type: string,
      callback: typeof listener
    ) => {

      if (type === "message") {
        listener = callback;
      }

    }
  );

  await import("../src/workers/ocr.worker");

});

afterEach(() => {

  vi.unstubAllGlobals();

});

describe("MosaicVision OCR Worker Execution", () => {

  it("announces protocol readiness", () => {

    expect(postMessage).toHaveBeenCalledWith({
      type: "ready",
      protocolVersion: 1
    });

  });

  it("responds to ping requests", () => {

    dispatch({
      type: "ping",
      requestId: "ping-1"
    });

    expect(postMessage).toHaveBeenCalledWith({
      type: "pong",
      requestId: "ping-1"
    });

  });

  it("ignores malformed non-object messages", () => {

    postMessage.mockClear();

    dispatch(null);
    dispatch(undefined);
    dispatch("invalid");
    dispatch(123);

    expect(postMessage).not.toHaveBeenCalled();

  });

  it("rejects unknown request types", () => {

    dispatch({
      type: "unknown",
      requestId: "invalid-1"
    });

    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        code: "INVALID_REQUEST"
      })
    );

  });

  it("closes images with invalid request IDs", () => {

    const image = new MockImageBitmap();

    dispatch(scanRequest("", image));

    expect(image.close).toHaveBeenCalled();

    expect(mocks.extractOptimizedText)
      .not.toHaveBeenCalled();

  });

  it("rejects invalid scan profiles", () => {

    const request = {
      ...scanRequest(),
      profile: "unsupported"
    };

    dispatch(request);

    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        code: "INVALID_REQUEST"
      })
    );

    expect(request.image.close)
      .toHaveBeenCalled();

  });

  it("rejects missing OCR configuration", () => {

    dispatch({
      ...scanRequest(),
      config: {}
    });

    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        code: "INVALID_REQUEST"
      })
    );

  });

  it("rejects invalid image dimensions", () => {

    dispatch(
      scanRequest(
        "invalid-image",
        new MockImageBitmap(0, 600)
      )
    );

    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        code: "INVALID_REQUEST"
      })
    );

  });

  it("rejects oversized images", async () => {

    const image =
      new MockImageBitmap(10000, 10000);

    dispatch(scanRequest("large", image));

    await settle();

    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        code: "INVALID_REQUEST"
      })
    );

    expect(mocks.extractOptimizedText)
      .not.toHaveBeenCalled();

    expect(image.close).toHaveBeenCalled();

  });

  it("handles missing OffscreenCanvas support", () => {

    vi.stubGlobal("OffscreenCanvas", undefined);

    dispatch(scanRequest());

    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        code: "UNSUPPORTED_ENVIRONMENT"
      })
    );

  });

  it("executes the optimized OCR pipeline", async () => {

    dispatch(scanRequest());

    await settle();

    expect(mocks.extractOptimizedText)
      .toHaveBeenCalledOnce();

    expect(postMessage).toHaveBeenCalledWith({
      type: "result",
      requestId: "scan-1",
      result
    });

  });

  it("draws transferred images onto a worker canvas", async () => {

    const image = new MockImageBitmap();

    dispatch(scanRequest("draw", image));

    await settle();

    const canvas =
      MockOffscreenCanvas.instances[0]!;

    expect(canvas.context.drawImage)
      .toHaveBeenCalledWith(image, 0, 0);

    expect(image.close).toHaveBeenCalled();

  });

  it("releases canvas resources after completion", async () => {

    dispatch(scanRequest());

    await settle();

    const canvas =
      MockOffscreenCanvas.instances[0]!;

    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);

  });

  it("forwards OCR progress updates", async () => {

    mocks.extractOptimizedText.mockImplementation(
      async (_canvas, _config, options) => {

        options.onProgress(1, 3, 0);

        return result;

      }
    );

    dispatch(scanRequest());

    await settle();

    expect(postMessage).toHaveBeenCalledWith({
      type: "progress",
      requestId: "scan-1",
      completed: 1,
      total: 3,
      angleDegrees: 0
    });

  });

  it("rejects concurrent scan requests", async () => {

    let finish!: (value: typeof result) => void;

    mocks.extractOptimizedText.mockImplementation(
      () => new Promise(resolve => {
        finish = resolve;
      })
    );

    dispatch(scanRequest("first"));

    const second = new MockImageBitmap();

    dispatch(scanRequest("second", second));

    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        requestId: "second",
        code: "WORKER_BUSY"
      })
    );

    expect(second.close).toHaveBeenCalled();

    finish(result);

    await settle();

  });

  it("handles OCR execution errors", async () => {

    mocks.extractOptimizedText.mockRejectedValue(
      new Error("Internal test failure")
    );

    dispatch(scanRequest());

    await settle();

    expect(postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        code: "SCAN_FAILED"
      })
    );

  });

  it("releases canvas resources after errors", async () => {

    mocks.extractOptimizedText.mockRejectedValue(
      new Error("Test failure")
    );

    dispatch(scanRequest());

    await settle();

    const canvas =
      MockOffscreenCanvas.instances[0]!;

    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);

  });

  it("supports cooperative cancellation", async () => {

    let finish!: (value: typeof result) => void;

    mocks.extractOptimizedText.mockImplementation(
      () => new Promise(resolve => {
        finish = resolve;
      })
    );

    dispatch(scanRequest("cancel-me"));

    dispatch({
      type: "cancel",
      requestId: "cancel-me"
    });

    const options =
      mocks.extractOptimizedText.mock.calls[0]![2];

    expect(options.signal.aborted).toBe(true);

    finish(result);

    await settle();

    expect(postMessage).toHaveBeenCalledWith({
      type: "cancelled",
      requestId: "cancel-me"
    });

  });

  it("ignores unrelated cancellation requests", async () => {

    let finish!: (value: typeof result) => void;

    mocks.extractOptimizedText.mockImplementation(
      () => new Promise(resolve => {
        finish = resolve;
      })
    );

    dispatch(scanRequest("active"));

    dispatch({
      type: "cancel",
      requestId: "unrelated"
    });

    const options =
      mocks.extractOptimizedText.mock.calls[0]![2];

    expect(options.signal.aborted).toBe(false);

    finish(result);

    await settle();

  });

  it("accepts another scan after completion", async () => {

    dispatch(scanRequest("first"));

    await settle();

    dispatch(scanRequest("second"));

    await settle();

    expect(mocks.extractOptimizedText)
      .toHaveBeenCalledTimes(2);

    expect(postMessage).toHaveBeenCalledWith({
      type: "result",
      requestId: "second",
      result
    });

  });

});
