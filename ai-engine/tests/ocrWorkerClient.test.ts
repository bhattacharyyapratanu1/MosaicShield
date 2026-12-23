import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  OCRWorkerClient
} from "../src/workers/ocrWorkerClient";

import type {
  OCRWorkerResponse
} from "../src/workers/ocrWorkerProtocol";

import type {
  OptimizedOCRResult
} from "../src/optimizedOCR";

const config = {
  wasmPath: "/wasm/",
  detectionPath: "/models/detection.onnx",
  recognitionPath: "/models/recognition.onnx",
  dictionaryPath: "/models/dictionary.txt"
};

const result: OptimizedOCRResult = {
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

class MockWorker {

  static instances: MockWorker[] = [];

  onmessage:
    ((event: MessageEvent<OCRWorkerResponse>) => void)
    | null = null;

  onerror: (() => void) | null = null;

  onmessageerror: (() => void) | null = null;

  postMessage = vi.fn();

  terminate = vi.fn();

  constructor() {

    MockWorker.instances.push(this);

  }

  emit(message: OCRWorkerResponse): void {

    this.onmessage?.({
      data: message
    } as MessageEvent<OCRWorkerResponse>);

  }

  ready(): void {

    this.emit({
      type: "ready",
      protocolVersion: 1
    });

  }

}

function makeImage() {

  return {
    width: 800,
    height: 600,
    close: vi.fn()
  } as unknown as ImageBitmap;

}

function currentWorker(): MockWorker {

  const worker = MockWorker.instances.at(-1);

  if (!worker) {
    throw new Error("No mock worker exists.");
  }

  return worker;

}

let client: OCRWorkerClient;

beforeEach(() => {

  MockWorker.instances = [];

  vi.stubGlobal("Worker", MockWorker);

  client = new OCRWorkerClient();

});

afterEach(() => {

  client.dispose();

  vi.useRealTimers();

  vi.unstubAllGlobals();

});

async function startScan(
  options: Parameters<OCRWorkerClient["scan"]>[2] = {}
) {

  const image = makeImage();

  const task = client.scan(
    image,
    config,
    options
  );

  const worker = currentWorker();

  worker.ready();

  await Promise.resolve();

  const request =
    worker.postMessage.mock.calls[0]?.[0];

  return {
    image,
    task,
    worker,
    request
  };

}

describe("MosaicVision OCR Worker Client", () => {

  it("starts in an idle state", () => {

    expect(client.isBusy()).toBe(false);

  });

  it("reports busy during initialization", async () => {

    const task = client.scan(makeImage(), config);

    const assertion = expect(task)
      .rejects.toMatchObject({ name: "AbortError" });

    expect(client.isBusy()).toBe(true);

    client.cancel();

    await assertion;

  });

  it("transfers image ownership to the worker", async () => {

    const { image, task, worker, request } =
      await startScan();

    expect(worker.postMessage)
      .toHaveBeenCalledWith(request, [image]);

    worker.emit({
      type: "result",
      requestId: request.requestId,
      result
    });

    await expect(task).resolves.toEqual(result);

    expect(image.close).not.toHaveBeenCalled();

  });

  it("uses the smart profile by default", async () => {

    const { task, worker, request } =
      await startScan();

    expect(request.profile).toBe("smart");

    worker.emit({
      type: "result",
      requestId: request.requestId,
      result
    });

    await task;

  });

  it("supports an explicit deep profile", async () => {

    const { task, worker, request } =
      await startScan({ profile: "deep" });

    expect(request.profile).toBe("deep");

    worker.emit({
      type: "result",
      requestId: request.requestId,
      result
    });

    await task;

  });

  it("forwards progress updates", async () => {

    const onProgress = vi.fn();

    const { task, worker, request } =
      await startScan({ onProgress });

    worker.emit({
      type: "progress",
      requestId: request.requestId,
      completed: 1,
      total: 3,
      angleDegrees: 0
    });

    expect(onProgress)
      .toHaveBeenCalledWith(1, 3, 0);

    worker.emit({
      type: "result",
      requestId: request.requestId,
      result
    });

    await task;

  });

  it("ignores unrelated progress messages", async () => {

    const onProgress = vi.fn();

    const { task, worker, request } =
      await startScan({ onProgress });

    worker.emit({
      type: "progress",
      requestId: "unrelated-request",
      completed: 1,
      total: 3,
      angleDegrees: 0
    });

    expect(onProgress).not.toHaveBeenCalled();

    worker.emit({
      type: "result",
      requestId: request.requestId,
      result
    });

    await task;

  });

  it("returns to idle after a successful scan", async () => {

    const { task, worker, request } =
      await startScan();

    worker.emit({
      type: "result",
      requestId: request.requestId,
      result
    });

    await task;

    expect(client.isBusy()).toBe(false);

  });

  it("rejects concurrent scans", async () => {

    const { task, worker, request } =
      await startScan();

    const secondImage = makeImage();

    await expect(
      client.scan(secondImage, config)
    ).rejects.toThrow("already running");

    expect(secondImage.close)
      .toHaveBeenCalledOnce();

    worker.emit({
      type: "result",
      requestId: request.requestId,
      result
    });

    await task;

  });

  it("terminates the worker on cancellation", async () => {

    const { task, worker } = await startScan();

    const assertion = expect(task)
      .rejects.toMatchObject({ name: "AbortError" });

    client.cancel();

    await assertion;

    expect(worker.terminate).toHaveBeenCalledOnce();

    expect(client.isBusy()).toBe(false);

  });

  it("supports AbortSignal cancellation", async () => {

    const controller = new AbortController();

    const { task, worker } = await startScan({
      signal: controller.signal
    });

    const assertion = expect(task)
      .rejects.toMatchObject({ name: "AbortError" });

    controller.abort();

    await assertion;

    expect(worker.terminate).toHaveBeenCalledOnce();

  });

  it("rejects already-aborted requests", async () => {

    const controller = new AbortController();

    controller.abort();

    const image = makeImage();

    await expect(
      client.scan(image, config, {
        signal: controller.signal
      })
    ).rejects.toMatchObject({ name: "AbortError" });

    expect(image.close).toHaveBeenCalledOnce();

    expect(MockWorker.instances).toHaveLength(0);

  });

  it("handles structured worker errors", async () => {

    const { task, worker, request } =
      await startScan();

    const assertion = expect(task)
      .rejects.toThrow("SCAN_FAILED");

    worker.emit({
      type: "error",
      requestId: request.requestId,
      code: "SCAN_FAILED",
      message: "Test failure"
    });

    await assertion;

    expect(client.isBusy()).toBe(false);

  });

  it("handles worker execution failures", async () => {

    const { task, worker } = await startScan();

    const assertion = expect(task)
      .rejects.toThrow("execution failed");

    worker.onerror?.();

    await assertion;

    expect(worker.terminate).toHaveBeenCalledOnce();

  });

  it("rejects incompatible protocol versions", async () => {

    const image = makeImage();

    const task = client.scan(image, config);

    const assertion = expect(task)
      .rejects.toThrow("protocol mismatch");

    currentWorker().emit({
      type: "ready",
      protocolVersion: 999
    });

    await assertion;

    expect(image.close).toHaveBeenCalledOnce();

  });

  it("rejects invalid scan timeouts", async () => {

    const image = makeImage();

    await expect(
      client.scan(image, config, {
        timeoutMs: -1
      })
    ).rejects.toThrow("Invalid OCR timeout");

    expect(image.close).toHaveBeenCalledOnce();

  });

  it("terminates scans that exceed their timeout", async () => {

    vi.useFakeTimers();

    const { task, worker } =
      await startScan({ timeoutMs: 100 });

    const assertion = expect(task)
      .rejects.toThrow("scan timed out");

    await vi.advanceTimersByTimeAsync(101);

    await assertion;

    expect(worker.terminate).toHaveBeenCalledOnce();

  });

  it("rejects worker initialization timeouts", async () => {

    vi.useFakeTimers();

    const image = makeImage();

    const task = client.scan(image, config);

    const assertion = expect(task)
      .rejects.toThrow("initialization timed out");

    await vi.advanceTimersByTimeAsync(30001);

    await assertion;

    expect(image.close).toHaveBeenCalledOnce();

  });

  it("rejects scans after disposal", async () => {

    client.dispose();

    const image = makeImage();

    await expect(
      client.scan(image, config)
    ).rejects.toThrow("disposed");

    expect(image.close).toHaveBeenCalledOnce();

  });

  it("reuses the worker after successful scans", async () => {

    const first = await startScan();

    first.worker.emit({
      type: "result",
      requestId: first.request.requestId,
      result
    });

    await first.task;

    const secondTask = client.scan(
      makeImage(),
      config
    );

    await Promise.resolve();

    const secondRequest =
      first.worker.postMessage.mock.calls[1]?.[0];

    first.worker.emit({
      type: "result",
      requestId: secondRequest.requestId,
      result
    });

    await secondTask;

    expect(MockWorker.instances).toHaveLength(1);

  });

});
