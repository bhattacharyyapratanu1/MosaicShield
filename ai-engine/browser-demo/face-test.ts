import { detectFacesMultiScale } from "../src/multiScaleFaceDetector";

const input = document.querySelector<HTMLInputElement>(
  "#imageInput"
)!;

const button = document.querySelector<HTMLButtonElement>(
  "#scanButton"
)!;

const canvas = document.querySelector<HTMLCanvasElement>(
  "#preview"
)!;

const status = document.querySelector<HTMLParagraphElement>(
  "#status"
)!;

const results = document.querySelector<HTMLPreElement>(
  "#results"
)!;

const context = canvas.getContext("2d")!;

const config = {
  wasmPath: "/node_modules/@mediapipe/tasks-vision/wasm",
  modelPath: "/models/blaze_face_short_range.tflite"
};

button.addEventListener("click", async () => {
  const file = input.files?.[0];

  if (!file) {
    status.textContent = "Please select a photograph.";
    return;
  }

  button.disabled = true;
  input.disabled = true;
  status.textContent = "Loading local AI model and scanning...";
  results.textContent = "Processing...";

  let bitmap: ImageBitmap | undefined;

  try {
    bitmap = await createImageBitmap(file);

    canvas.width = bitmap.width;
    canvas.height = bitmap.height;

    context.drawImage(bitmap, 0, 0);

    const start = performance.now();

    const findings = await detectFacesMultiScale(
      canvas,
      crypto.randomUUID(),
      config
    );

    const elapsed = performance.now() - start;

    context.strokeStyle = "#22c55e";
    context.fillStyle = "#22c55e";
    context.lineWidth = Math.max(3, canvas.width / 300);

    const fontSize = Math.max(16, canvas.width / 45);

    context.font = `${fontSize}px Arial`;

    findings.forEach((finding, index) => {
      const box = finding.bounding_box;

      if (!box) return;

      const x = box.x * canvas.width;
      const y = box.y * canvas.height;
      const width = box.width * canvas.width;
      const height = box.height * canvas.height;

      context.strokeRect(x, y, width, height);

      const confidence = Math.round(
        finding.confidence * 100
      );

      context.fillText(
        `Face ${index + 1}: ${confidence}%`,
        x,
        Math.max(fontSize, y - 8)
      );
    });

    status.textContent =
      `${findings.length} face(s) detected in ` +
      `${elapsed.toFixed(0)} ms.`;

    results.textContent = JSON.stringify(
      findings, null, 2
    );
  } catch (error) {
    status.textContent = "Face detection failed.";

    results.textContent =
      error instanceof Error
        ? error.message
        : String(error);

    console.error(error);
  } finally {
    bitmap?.close();
    button.disabled = false;
    input.disabled = false;
  }
});
