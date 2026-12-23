import {
  OCR_WORKER_PROTOCOL_VERSION
} from "./ocrWorkerProtocol";

import type {
  OCRWorkerRequest,
  OCRWorkerResponse,
  OCRWorkerScanRequest,
  OCRWorkerErrorResponse
} from "./ocrWorkerProtocol";

import {
  extractOptimizedText
} from "../optimizedOCR";

interface OCRWorkerScope {

  postMessage(message: OCRWorkerResponse): void;

  addEventListener(
    type: "message",
    listener: (event: MessageEvent<unknown>) => void
  ): void;

}

const scope =
  globalThis as unknown as OCRWorkerScope;

interface ActiveScan {

  requestId: string;
  controller: AbortController;

}

let activeScan: ActiveScan | null = null;

function send(message: OCRWorkerResponse): void {

  scope.postMessage(message);

}

function sendError(
  requestId: string,
  code: OCRWorkerErrorResponse["code"],
  message: string
): void {

  send({
    type: "error",
    requestId,
    code,
    message
  });

}

function isRecord(
  value: unknown
): value is Record<string, unknown> {

  return (
    typeof value === "object" &&
    value !== null
  );

}

function isValidRequestId(
  value: unknown
): value is string {

  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= 128
  );

}

function isValidImage(
  value: unknown
): value is ImageBitmap {

  return (
    typeof ImageBitmap !== "undefined" &&
    value instanceof ImageBitmap &&
    value.width > 0 &&
    value.height > 0
  );

}

function closeImage(value: unknown): void {

  if (
    typeof ImageBitmap !== "undefined" &&
    value instanceof ImageBitmap
  ) {
    value.close();
  }

}

function isValidConfig(value: unknown): boolean {

  if (!isRecord(value)) {
    return false;
  }

  return [
    "wasmPath",
    "detectionPath",
    "recognitionPath",
    "dictionaryPath"
  ].every(key => {

    const path = value[key];

    return (
      typeof path === "string" &&
      path.trim().length > 0 &&
      path.length <= 4096
    );

  });

}

function isValidScan(
  value: Record<string, unknown>
): boolean {

  return (
    isValidImage(value.image) &&
    isValidConfig(value.config) &&
    (
      value.profile === "quick" ||
      value.profile === "smart" ||
      value.profile === "deep"
    )
  );

}

async function handleScan(
  request: OCRWorkerScanRequest
): Promise<void> {

  const { requestId, image, config, profile } =
    request;

  if (activeScan) {

    image.close();

    sendError(
      requestId,
      "WORKER_BUSY",
      "Another OCR scan is already running."
    );

    return;

  }

  if (typeof OffscreenCanvas !== "function") {

    image.close();

    sendError(
      requestId,
      "UNSUPPORTED_ENVIRONMENT",
      "OffscreenCanvas is unavailable."
    );

    return;

  }

  const controller = new AbortController();

  activeScan = {
    requestId,
    controller
  };

  let canvas: OffscreenCanvas | null = null;

  try {

    if (
      image.width > 16384 ||
      image.height > 16384 ||
      image.width * image.height > 40000000
    ) {

      sendError(
        requestId,
        "INVALID_REQUEST",
        "Image exceeds the supported OCR size limit."
      );

      return;

    }

    canvas = new OffscreenCanvas(
      image.width,
      image.height
    );

    const context = canvas.getContext("2d");

    if (!context) {

      throw new Error(
        "Could not initialize worker canvas."
      );

    }

    context.fillStyle = "#ffffff";

    context.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    context.drawImage(image, 0, 0);

    image.close();

    const result = await extractOptimizedText(

      canvas,
      config,

      {
        profile,
        signal: controller.signal,

        onProgress(completed, total, angle) {

          if (!controller.signal.aborted) {

            send({
              type: "progress",
              requestId,
              completed,
              total,
              angleDegrees: angle
            });

          }

        }

      }

    );

    if (
      controller.signal.aborted ||
      result.status === "cancelled"
    ) {

      send({
        type: "cancelled",
        requestId
      });

    } else {

      send({
        type: "result",
        requestId,
        result
      });

    }

  } catch {

    if (controller.signal.aborted) {

      send({
        type: "cancelled",
        requestId
      });

    } else {

      sendError(
        requestId,
        "SCAN_FAILED",
        "Background OCR processing failed."
      );

    }

  } finally {

    image.close();

    if (canvas) {

      canvas.width = 0;
      canvas.height = 0;

    }

    activeScan = null;

  }

}

scope.addEventListener("message", event => {

  const value = event.data;

  if (!isRecord(value)) {
    return;
  }

  if (!isValidRequestId(value.requestId)) {

    closeImage(value.image);

    return;

  }

  const requestId = value.requestId;

  if (value.type === "ping") {

    closeImage(value.image);

    send({
      type: "pong",
      requestId
    });

    return;

  }

  if (value.type === "cancel") {

    closeImage(value.image);

    if (activeScan?.requestId === requestId) {

      activeScan.controller.abort();

    }

    return;

  }

  if (
    value.type !== "scan" ||
    !isValidScan(value)
  ) {

    closeImage(value.image);

    sendError(
      requestId,
      "INVALID_REQUEST",
      "Invalid OCR worker request."
    );

    return;

  }

  const request =
    value as unknown as OCRWorkerRequest;

  if (request.type === "scan") {

    void handleScan(request);

  }

});

send({
  type: "ready",
  protocolVersion: OCR_WORKER_PROTOCOL_VERSION
});
