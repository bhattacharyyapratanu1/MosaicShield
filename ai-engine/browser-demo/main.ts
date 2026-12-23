import { analyzeImage } from "../src/index";

const imageInput =
  document.querySelector<HTMLInputElement>("#imageInput")!;

const captionInput =
  document.querySelector<HTMLTextAreaElement>("#captionInput")!;

const scanButton =
  document.querySelector<HTMLButtonElement>("#scanButton")!;

const status =
  document.querySelector<HTMLParagraphElement>("#status")!;

const preview =
  document.querySelector<HTMLCanvasElement>("#preview")!;

const results =
  document.querySelector<HTMLPreElement>("#results")!;

const context = preview.getContext("2d")!;

const faceConfig = {
  wasmPath: "/node_modules/@mediapipe/tasks-vision/wasm",
  modelPath: "/models/blaze_face_short_range.tflite"
};

scanButton.addEventListener("click", async () => {

  const file = imageInput.files?.[0];

  if (!file) {
    status.textContent = "Please select an image first.";
    return;
  }

  scanButton.disabled = true;
  imageInput.disabled = true;
  captionInput.disabled = true;

  status.textContent = "Initializing MosaicVision...";
  results.textContent = "Analysis in progress...";

  context.clearRect(0, 0, preview.width, preview.height);

  let bitmap: ImageBitmap | undefined;

  try {

    bitmap = await createImageBitmap(file);

    preview.width = bitmap.width;
    preview.height = bitmap.height;

    context.drawImage(bitmap, 0, 0);

    const pixels = context.getImageData(
      0,
      0,
      bitmap.width,
      bitmap.height
    ).data;

    status.textContent =
      "Analyzing text, faces, metadata, QR codes and barcodes...";

    const start = performance.now();

    const analysis = await analyzeImage({
      content_id: crypto.randomUUID(),
      image: file,
      dimensions: {
        width: bitmap.width,
        height: bitmap.height
      },
      pixels,
      caption: captionInput.value,
      faceDetection: {
        canvas: preview,
        config: faceConfig
      }
    });

    const elapsed = performance.now() - start;

    for (const finding of analysis.findings) {

      const box = finding.bounding_box;

      if (!box) continue;

      const x = box.x * preview.width;
      const y = box.y * preview.height;
      const width = box.width * preview.width;
      const height = box.height * preview.height;

      context.strokeStyle =
        finding.category === "face"
          ? "#22c55e"
          : finding.category === "qr_code"
            ? "#a855f7"
            : finding.category === "barcode"
              ? "#f59e0b"
              : "#ef4444";

      context.fillStyle = context.strokeStyle;

      context.lineWidth =
        Math.max(2, preview.width / 350);

      context.strokeRect(x, y, width, height);

      const fontSize =
        Math.max(12, preview.width / 65);

      context.font = `${fontSize}px Arial`;

      const confidence =
        Math.round(finding.confidence * 100);

      const label =
        `${finding.category.replace(/_/g, " ")} ${confidence}%`;

      context.fillText(
        label,
        x,
        Math.max(fontSize, y - 5)
      );

    }

    const faceCount = analysis.findings.filter(
      finding => finding.category === "face"
    ).length;

    results.textContent = JSON.stringify(
      analysis,
      null,
      2
    );

    status.textContent =
      `Analysis ${analysis.status}. ` +
      `${analysis.findings.length} privacy finding(s). ` +
      `${faceCount} face(s). ` +
      `${elapsed.toFixed(0)} ms.`;

    if (analysis.warnings.length > 0) {
      status.textContent +=
        ` ${analysis.warnings.length} warning(s).`;
    }

  } catch (error) {

    status.textContent = "Image analysis failed.";

    results.textContent =
      "Unable to process this image. Please try another supported image.";

    console.error(error);

  } finally {

    bitmap?.close();

    scanButton.disabled = false;
    imageInput.disabled = false;
    captionInput.disabled = false;

  }

});
