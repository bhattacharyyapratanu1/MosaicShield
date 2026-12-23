import {
  OCR_WORKER_PROTOCOL_VERSION
} from "./ocrWorkerProtocol";

import type {
  OCRWorkerProfile,
  OCRWorkerResponse,
  OCRWorkerScanRequest
} from "./ocrWorkerProtocol";

import type {
  NeuralOCRConfig
} from "../neuralOCR";

import type {
  OptimizedOCRResult
} from "../optimizedOCR";

export interface OCRWorkerClientOptions {

  profile?: OCRWorkerProfile;
  signal?: AbortSignal;
  timeoutMs?: number;

  onProgress?: (
    completed: number,
    total: number,
    angleDegrees: number
  ) => void;

}

interface PendingScan {

  requestId: string;

  resolve: (result: OptimizedOCRResult) => void;

  reject: (error: Error) => void;

  cleanup: () => void;

  onProgress?: OCRWorkerClientOptions["onProgress"];

}

export class OCRWorkerClient {

  private worker: Worker | null = null;

  private ready = false;

  private pending: PendingScan | null = null;

  private starting: Promise<void> | null = null;

  private rejectStartup:
    ((error: Error) => void) | null = null;

  private disposed = false;

  private createWorker(): Promise<void> {

    if (this.disposed) {

      return Promise.reject(
        new Error("OCR worker client has been disposed.")
      );

    }

    if (this.ready && this.worker) {

      return Promise.resolve();

    }

    if (this.starting) {

      return this.starting;

    }

    const worker = new Worker(

      new URL("./ocr.worker.ts", import.meta.url),

      {
        type: "module",
        name: "MosaicVision OCR Worker"
      }

    );

    this.worker = worker;

    this.starting = new Promise<void>(
      (resolve, reject) => {

        const timeout = setTimeout(() => {

          this.resetWorker(
            new Error("OCR worker initialization timed out.")
          );

        }, 30000);

        this.rejectStartup = error => {

          clearTimeout(timeout);

          reject(error);

        };

        worker.onmessage = (
          event: MessageEvent<OCRWorkerResponse>
        ) => {

          if (this.worker !== worker) {
            return;
          }

          const message = event.data;

          if (message.type === "ready") {

            if (
              message.protocolVersion !==
              OCR_WORKER_PROTOCOL_VERSION
            ) {

              this.resetWorker(
                new Error("OCR worker protocol mismatch.")
              );

              return;

            }

            clearTimeout(timeout);

            this.ready = true;
            this.rejectStartup = null;
            this.starting = null;

            resolve();

            return;

          }

          this.handleMessage(message);

        };

        worker.onerror = () => {

          if (this.worker === worker) {

            this.resetWorker(
              new Error("OCR worker execution failed.")
            );

          }

        };

        worker.onmessageerror = () => {

          if (this.worker === worker) {

            this.resetWorker(
              new Error("OCR worker communication failed.")
            );

          }

        };

      }
    );

    return this.starting;

  }

  private handleMessage(
    message: OCRWorkerResponse
  ): void {

    const pending = this.pending;

    if (
      !pending ||
      !("requestId" in message) ||
      message.requestId !== pending.requestId
    ) {

      return;

    }

    switch (message.type) {

      case "progress":

        try {

          pending.onProgress?.(
            message.completed,
            message.total,
            message.angleDegrees
          );

        } catch {

          // UI callback errors must not interrupt OCR.

        }

        break;

      case "result":

        this.pending = null;

        pending.cleanup();

        pending.resolve(message.result);

        break;

      case "cancelled":

        this.pending = null;

        pending.cleanup();

        pending.reject(
          new DOMException(
            "OCR scan cancelled.",
            "AbortError"
          )
        );

        break;

      case "error":

        this.pending = null;

        pending.cleanup();

        pending.reject(
          new Error(
            `${message.code}: ${message.message}`
          )
        );

        break;

    }

  }

  private resetWorker(error: Error): void {

    const pending = this.pending;

    const rejectStartup = this.rejectStartup;

    this.pending = null;
    this.rejectStartup = null;

    this.worker?.terminate();

    this.worker = null;
    this.ready = false;
    this.starting = null;

    rejectStartup?.(error);

    if (pending) {

      pending.cleanup();

      pending.reject(error);

    }

  }

  async scan(

    image: ImageBitmap,
    config: NeuralOCRConfig,
    options: OCRWorkerClientOptions = {}

  ): Promise<OptimizedOCRResult> {

    let transferred = false;

    try {

      if (this.disposed) {

        throw new Error(
          "OCR worker client has been disposed."
        );

      }

      if (options.signal?.aborted) {

        throw new DOMException(
          "OCR scan cancelled.",
          "AbortError"
        );

      }

      const timeoutMs =
        options.timeoutMs ?? 120000;

      if (
        !Number.isFinite(timeoutMs) ||
        timeoutMs <= 0 ||
        timeoutMs > 600000
      ) {

        throw new Error("Invalid OCR timeout.");

      }

      if (this.pending) {

        throw new Error(
          "An OCR scan is already running."
        );

      }

      await this.createWorker();

      if (options.signal?.aborted) {

        throw new DOMException(
          "OCR scan cancelled.",
          "AbortError"
        );

      }

      if (this.pending) {

        throw new Error(
          "An OCR scan is already running."
        );

      }

      const worker = this.worker;

      if (!worker || !this.ready) {

        throw new Error(
          "OCR worker is unavailable."
        );

      }

      const requestId = crypto.randomUUID();

      return await new Promise<OptimizedOCRResult>(
        (resolve, reject) => {

          const abort = () => {

            this.cancel();

          };

          const timeout = setTimeout(() => {

            this.resetWorker(
              new Error("OCR scan timed out.")
            );

          }, timeoutMs);

          const cleanup = () => {

            clearTimeout(timeout);

            options.signal?.removeEventListener(
              "abort",
              abort
            );

          };

          this.pending = {

            requestId,
            resolve,
            reject,
            cleanup,
            onProgress: options.onProgress

          };

          options.signal?.addEventListener(
            "abort",
            abort,
            { once: true }
          );

          if (options.signal?.aborted) {

            abort();

            return;

          }

          const request: OCRWorkerScanRequest = {

            type: "scan",
            requestId,
            image,
            config,
            profile: options.profile ?? "smart"

          };

          try {

            worker.postMessage(request, [image]);

            transferred = true;

          } catch {

            this.resetWorker(
              new Error("Could not transfer image to OCR worker.")
            );

          }

        }
      );

    } finally {

      if (!transferred) {

        image.close();

      }

    }

  }

  cancel(): void {

    if (!this.pending && !this.starting) {
      return;
    }

    this.resetWorker(

      new DOMException(
        "OCR scan cancelled.",
        "AbortError"
      )

    );

  }

  isBusy(): boolean {

    return (
      this.pending !== null ||
      this.starting !== null
    );

  }

  dispose(): void {

    this.disposed = true;

    this.resetWorker(
      new Error("OCR worker client disposed.")
    );

  }

}
