import {
  OCRWorkerClient
} from "../src/workers/ocrWorkerClient";

import type {
  NeuralOCRConfig
} from "../src/neuralOCR";

const imageInput = document.querySelector(
  "#imageInput"
) as HTMLInputElement;

const profileInput = document.querySelector(
  "#scanProfile"
) as HTMLSelectElement;

const scanButton = document.querySelector(
  "#scanButton"
) as HTMLButtonElement;

const cancelButton = document.querySelector(
  "#cancelButton"
) as HTMLButtonElement;

const preview = document.querySelector(
  "#preview"
) as HTMLCanvasElement;

const status = document.querySelector(
  "#status"
) as HTMLParagraphElement;

const progress = document.querySelector(
  "#progress"
) as HTMLProgressElement;

const results = document.querySelector(
  "#results"
) as HTMLPreElement;

const benchmarkResults = document.querySelector(
  "#benchmarkResults"
) as HTMLTableSectionElement;

const workerClient = new OCRWorkerClient();

const modelPath =
  "/node_modules/@gutenye/ocr-models/assets/";

const config: NeuralOCRConfig = {

  wasmPath:
    "/node_modules/onnxruntime-web/dist/",

  detectionPath:
    modelPath + "ch_PP-OCRv4_det_infer.onnx",

  recognitionPath:
    modelPath + "ch_PP-OCRv4_rec_infer.onnx",

  dictionaryPath:
    modelPath + "ppocr_keys_v1.txt"

};

let controller: AbortController | null = null;

const activity = document.createElement("p");

activity.style.color = "#22c55e";
activity.style.fontFamily = "monospace";

status.insertAdjacentElement(
  "afterend",
  activity
);

const responsivenessButton =
  document.createElement("button");

responsivenessButton.textContent =
  "Test UI Responsiveness";

activity.insertAdjacentElement(
  "afterend",
  responsivenessButton
);

let clicks = 0;
let ticks = 0;
let maximumDelay = 0;
let previousTick = performance.now();

responsivenessButton.addEventListener(
  "click",
  () => {

    clicks++;

    responsivenessButton.textContent =
      `UI responding: ${clicks} clicks`;

  }
);

const heartbeat = window.setInterval(() => {

  const now = performance.now();

  const delay = Math.max(
    0,
    now - previousTick - 100
  );

  previousTick = now;

  ticks++;

  if (controller) {

    maximumDelay = Math.max(
      maximumDelay,
      delay
    );

  }

  activity.textContent =
    `Main thread active | Tick: ${ticks} | Maximum scan delay: ${maximumDelay.toFixed(0)} ms`;

}, 100);

imageInput.addEventListener("change", () => {

  benchmarkResults.replaceChildren();

  results.textContent = "Ready for testing.";

  progress.value = 0;

  status.textContent = "Image selected.";

});

cancelButton.addEventListener("click", () => {

  controller?.abort();

  workerClient.cancel();

  status.textContent = "Cancelling OCR scan...";

});

scanButton.addEventListener("click", async () => {

  if (controller) {
    return;
  }

  const file = imageInput.files?.[0];

  if (!file) {

    status.textContent =
      "Please select an image first.";

    return;

  }

  const profile = profileInput.value as
    "quick" | "smart" | "deep";

  const scanController = new AbortController();

  controller = scanController;

  scanButton.disabled = true;
  cancelButton.disabled = false;
  imageInput.disabled = true;
  profileInput.disabled = true;

  progress.value = 0;

  maximumDelay = 0;
  previousTick = performance.now();

  clicks = 0;

  responsivenessButton.textContent =
    "Test UI Responsiveness";

  results.textContent = "Processing...";

  status.textContent =
    "Preparing image and initializing dedicated OCR worker...";

  let bitmap: ImageBitmap | undefined;

  const totalStarted = performance.now();

  try {

    bitmap = await createImageBitmap(file);

    if (scanController.signal.aborted) {

      throw new DOMException(
        "OCR scan cancelled.",
        "AbortError"
      );

    }

    if (
      bitmap.width > 16384 ||
      bitmap.height > 16384 ||
      bitmap.width * bitmap.height > 40000000
    ) {

      throw new Error(
        "Image exceeds supported OCR size limit."
      );

    }

    const previewScale = Math.min(
      1,
      1600 / Math.max(
        bitmap.width,
        bitmap.height
      )
    );

    preview.width = Math.max(
      1,
      Math.round(bitmap.width * previewScale)
    );

    preview.height = Math.max(
      1,
      Math.round(bitmap.height * previewScale)
    );

    const previewContext =
      preview.getContext("2d");

    if (!previewContext) {

      throw new Error("Preview unavailable.");

    }

    previewContext.fillStyle = "#ffffff";

    previewContext.fillRect(
      0,
      0,
      preview.width,
      preview.height
    );

    previewContext.drawImage(
      bitmap,
      0,
      0,
      preview.width,
      preview.height
    );

    const started = performance.now();

    const workerImage = bitmap;

    bitmap = undefined;

    const result = await workerClient.scan(

      workerImage,

      config,

      {

        profile,

        signal: scanController.signal,

        timeoutMs: 120000,

        onProgress(completed, total, angle) {

          progress.value =
            total > 0
              ? completed / total * 100
              : 0;

          status.textContent =
            `Worker completed ${completed}/${total} angles. Last angle: ${angle} degrees.`;

        }

      }

    );

    const elapsed =
      (performance.now() - started) / 1000;

    previewContext.strokeStyle = "#22c55e";

    previewContext.lineWidth = Math.max(
      2,
      preview.width / 500
    );

    for (const region of result.regions) {

      const box = region.bounding_box;

      previewContext.strokeRect(

        box.x * preview.width,

        box.y * preview.height,

        box.width * preview.width,

        box.height * preview.height

      );

    }

    const row = benchmarkResults.insertRow();

    const values = [

      profile,

      `${elapsed.toFixed(2)} s`,

      String(result.regions.length),

      String(result.duplicatesRemoved),

      result.status

    ];

    for (const value of values) {

      row.insertCell().textContent = value;

    }

    results.textContent = JSON.stringify(

      {

        ...result,

        executionMode: "dedicated-web-worker",

        wallClockSeconds: Number(
          elapsed.toFixed(2)
        ),

        totalElapsedSeconds: Number(
          (
            (performance.now() - totalStarted)
            / 1000
          ).toFixed(2)
        ),

        maximumMainThreadTimerDelayMs:
          Math.round(maximumDelay),

        responsivenessClicks: clicks

      },

      null,

      2

    );

    if (result.status === "success") {

      progress.value = 100;

    }

    status.textContent =
      `${profile.toUpperCase()} worker scan: ${result.status}. Time: ${elapsed.toFixed(2)} seconds.`;

  } catch (error) {

    if (
      scanController.signal.aborted ||
      (
        error instanceof Error &&
        error.name === "AbortError"
      )
    ) {

      status.textContent = "OCR scan cancelled.";

      results.textContent =
        "Scan cancelled. The next scan can start normally.";

    } else {

      status.textContent = "OCR worker scan failed.";

      results.textContent =
        error instanceof Error
          ? error.message
          : String(error);

      console.error(error);

    }

  } finally {

    bitmap?.close();

    controller = null;

    scanButton.disabled = false;
    cancelButton.disabled = true;
    imageInput.disabled = false;
    profileInput.disabled = false;

  }

});

window.addEventListener("pagehide", event => {

  if (!event.persisted) {

    window.clearInterval(heartbeat);

    workerClient.dispose();

  }

});
