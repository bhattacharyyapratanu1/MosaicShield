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
      "Analyzing text, metadata and QR codes locally...";

    const analysis = await analyzeImage({
      content_id: crypto.randomUUID(),
      image: file,
      dimensions: {
        width: bitmap.width,
        height: bitmap.height
      },
      pixels,
      caption: captionInput.value
    });

    for (const finding of analysis.findings) {

      const box = finding.bounding_box;

      if (!box) continue;

      const x = box.x * preview.width;
      const y = box.y * preview.height;
      const width = box.width * preview.width;
      const height = box.height * preview.height;

      context.strokeStyle =
        finding.category === "qr_code"
          ? "#a855f7"
          : "#ef4444";

      context.lineWidth =
        Math.max(2, preview.width / 350);

      context.strokeRect(x, y, width, height);

    }

    results.textContent = JSON.stringify(
      analysis,
      null,
      2
    );

    status.textContent =
      `Analysis ${analysis.status}. ` +
      `${analysis.findings.length} privacy finding(s).`;

  } catch {

    status.textContent = "Image analysis failed.";

    results.textContent =
      "Unable to process this image. Please try another supported image.";

  } finally {

    bitmap?.close();

    scanButton.disabled = false;
    imageInput.disabled = false;
    captionInput.disabled = false;

  }

});
