import cv from "@techstark/opencv-js";

import {
  splitIntoLineImages
} from "../src/ocrBackend/splitIntoLineImages";

const button =
  document.querySelector<HTMLButtonElement>("#run")!;

const status =
  document.querySelector<HTMLParagraphElement>("#status")!;

const source =
  document.querySelector<HTMLCanvasElement>("#source")!;

const mask =
  document.querySelector<HTMLCanvasElement>("#mask")!;

const crops =
  document.querySelector<HTMLDivElement>("#crops")!;

const results =
  document.querySelector<HTMLPreElement>("#results")!;

async function waitForOpenCV(): Promise<void> {

  const start = performance.now();

  while (
    typeof cv.Mat !== "function" ||
    typeof cv.matFromImageData !== "function"
  ) {

    if (performance.now() - start > 30000) {
      throw new Error("OpenCV initialization timed out.");
    }

    await new Promise(resolve =>
      setTimeout(resolve, 100)
    );

  }

}

function prepareImages() {

  source.width = mask.width = 800;
  source.height = mask.height = 400;

  const ctx = source.getContext("2d")!;
  const mctx = mask.getContext("2d")!;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 800, 400);

  ctx.fillStyle = "#111111";
  ctx.font = "bold 30px Arial";

  ctx.fillText("DEMO STUDENT ID", 100, 110);
  ctx.fillText("DEMO2026", 100, 220);

  mctx.fillStyle = "#000000";
  mctx.fillRect(0, 0, 800, 400);

  mctx.fillStyle = "#ffffff";

  mctx.fillRect(95, 78, 320, 40);
  mctx.fillRect(95, 188, 210, 40);

  return {
    sourceData: ctx.getImageData(0, 0, 800, 400),
    maskData: mctx.getImageData(0, 0, 800, 400)
  };

}

button.addEventListener("click", async () => {

  button.disabled = true;

  crops.replaceChildren();

  results.textContent = "";

  try {

    status.textContent = "Initializing OpenCV...";

    await waitForOpenCV();

    const { sourceData, maskData } = prepareImages();

    status.textContent = "Extracting text regions...";

    const start = performance.now();

    const lines = await splitIntoLineImages(
      maskData,
      sourceData
    );

    const elapsed = performance.now() - start;

    for (const line of lines) {

      const canvas = document.createElement("canvas");

      canvas.width = line.image.width;
      canvas.height = line.image.height;

      canvas.getContext("2d")!.putImageData(
        new ImageData(
          Uint8ClampedArray.from(line.image.data),
          line.image.width,
          line.image.height
        ),
        0,
        0
      );

      crops.appendChild(canvas);

    }

    const validPixels = lines.every(line =>
      line.image.data.length ===
      line.image.width * line.image.height * 4
    );

    const validCoordinates = lines.every(line =>
      line.box.length === 4 &&
      line.box.every(point =>
        Number.isFinite(point[0]) &&
        Number.isFinite(point[1]) &&
        point[0]! >= 0 &&
        point[0]! < source.width &&
        point[1]! >= 0 &&
        point[1]! < source.height
      )
    );

    const passed =
      lines.length === 2 &&
      validPixels &&
      validCoordinates;

    results.textContent = JSON.stringify({
      status: passed ? "PASS" : "FAIL",
      expectedRegions: 2,
      extractedRegions: lines.length,
      validPixels,
      validCoordinates,
      processingTimeMs: Number(elapsed.toFixed(2)),
      regions: lines.map(line => ({
        width: line.image.width,
        height: line.image.height,
        box: line.box
      }))
    }, null, 2);

    status.textContent = passed
      ? "Extraction test passed."
      : "Extraction test requires investigation.";

  } catch (error) {

    status.textContent = "Extraction failed.";

    results.textContent =
      error instanceof Error
        ? error.stack ?? error.message
        : String(error);

  } finally {

    button.disabled = false;

  }

});
