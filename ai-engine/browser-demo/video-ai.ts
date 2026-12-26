import { analyzeVideo } from "../src/video/videoAnalyzer";
import { validateVideoFile } from "../src/video/videoValidation";
import { OCRWorkerClient } from "../src/workers/ocrWorkerClient";
import type { ScanProfileName } from "../src/scanProfiles";
import type { VideoAnalysisResult } from "../src/video/videoTypes";

const fileInput = document.querySelector<HTMLInputElement>("#video-file")!;
const profileInput = document.querySelector<HTMLSelectElement>("#profile")!;
const analyzeButton = document.querySelector<HTMLButtonElement>("#analyze")!;
const cancelButton = document.querySelector<HTMLButtonElement>("#cancel")!;
const copyButton = document.querySelector<HTMLButtonElement>("#copy-report")!;
const preview = document.querySelector<HTMLVideoElement>("#preview")!;
const status = document.querySelector<HTMLParagraphElement>("#status")!;
const progress = document.querySelector<HTMLProgressElement>("#progress")!;
const progressText = document.querySelector<HTMLParagraphElement>("#progress-text")!;
const report = document.querySelector<HTMLPreElement>("#report")!;
const timeline = document.querySelector<HTMLDivElement>("#timeline")!;
const warningList = document.querySelector<HTMLUListElement>("#warnings")!;

const frameCount = document.querySelector<HTMLElement>("#frame-count")!;
const findingCount = document.querySelector<HTMLElement>("#finding-count")!;
const categoryCount = document.querySelector<HTMLElement>("#category-count")!;
const elapsed = document.querySelector<HTMLElement>("#elapsed")!;

const workerClient = new OCRWorkerClient();
let controller: AbortController | null = null;
let previewUrl: string | null = null;
let reportText = "";

const faceConfig = {
  wasmPath: "/node_modules/@mediapipe/tasks-vision/wasm",
  modelPath: "/models/blaze_face_short_range.tflite",
  diagnostics: false
};

const modelPath = "/node_modules/@gutenye/ocr-models/assets/";

const neuralConfig = {
  wasmPath: "/node_modules/onnxruntime-web/dist/",
  detectionPath: modelPath + "ch_PP-OCRv4_det_infer.onnx",
  recognitionPath: modelPath + "ch_PP-OCRv4_rec_infer.onnx",
  dictionaryPath: modelPath + "ppocr_keys_v1.txt"
};

function setBusy(busy: boolean): void {
  fileInput.disabled = busy;
  profileInput.disabled = busy;
  analyzeButton.disabled = busy;
  cancelButton.disabled = !busy;
}

function clearReport(): void {
  frameCount.textContent = "-";
  findingCount.textContent = "-";
  categoryCount.textContent = "-";
  elapsed.textContent = "-";
  timeline.textContent = "No analysis results yet.";
  warningList.replaceChildren();
  reportText = "";
  report.textContent = "Awaiting analysis...";
  copyButton.disabled = true;
  progress.value = 0;
}

function releasePreview(): void {
  preview.pause();
  preview.removeAttribute("src");
  preview.load();
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }
}

fileInput.addEventListener("change", () => {
  releasePreview();
  clearReport();
  const file = fileInput.files?.[0];
  if (!file) return;

  try {
    validateVideoFile(file);
    previewUrl = URL.createObjectURL(file);
    preview.src = previewUrl;
    status.textContent = "Video selected. Ready for analysis.";
    progressText.textContent = "Choose an analysis profile.";
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : "Invalid video.";
  }
});

function renderResult(result: VideoAnalysisResult, profile: ScanProfileName): void {
  frameCount.textContent = `${result.coverage.analyzed_frames}/${result.coverage.planned_frames}`;
  findingCount.textContent = String(result.findings.length);
  categoryCount.textContent = String(new Set(result.findings.map(item => item.category)).size);
  elapsed.textContent = `${(result.processing_time_ms / 1000).toFixed(2)}s`;

  timeline.replaceChildren();

  if (result.temporal_summaries.length === 0) {
    timeline.textContent = "No temporal summaries available. This does not establish that the video is safe.";
  }

  for (const summary of result.temporal_summaries) {
    const section = document.createElement("div");
    section.className = "observation";

    const heading = document.createElement("strong");
    heading.textContent = `${summary.category.replace(/_/g, " ")} - ${summary.highest_severity}`;

    const details = document.createElement("p");
    details.className = "muted";
    details.textContent = `${summary.observation_count} observations across ${summary.observed_frame_count} sampled frames.`;

    section.append(heading, details);

    for (const timestamp of summary.observed_timestamps_ms) {
      const button = document.createElement("button");
      button.textContent = `${(timestamp / 1000).toFixed(3)}s`;
      button.addEventListener("click", () => {
        if (preview.readyState >= 1) {
          preview.pause();
          preview.currentTime = timestamp / 1000;
        }
      });
      section.append(button);
    }

    timeline.append(section);
  }

  warningList.replaceChildren();
  for (const warning of result.warnings) {
    const item = document.createElement("li");
    item.textContent = warning;
    warningList.append(item);
  }

  reportText = JSON.stringify({ scan_profile: profile, ...result }, null, 2);
  report.textContent = reportText;
  copyButton.disabled = false;

  status.textContent = `Analysis ${result.status}. ${result.findings.length} privacy findings.`;
  progressText.textContent = `${result.coverage.analyzed_frames} usable frames out of ${result.coverage.planned_frames} planned samples.`;
}

cancelButton.addEventListener("click", () => {
  controller?.abort();
  cancelButton.disabled = true;
  status.textContent = "Cancellation requested...";
  progressText.textContent = "Waiting for the active AI stage to stop.";
});

analyzeButton.addEventListener("click", async () => {
  if (controller) return;
  const file = fileInput.files?.[0];

  if (!file) {
    status.textContent = "Please select a video first.";
    return;
  }

  clearReport();
  preview.pause();
  controller = new AbortController();
  const signal = controller.signal;
  const profile = profileInput.value as ScanProfileName;
  setBusy(true);

  status.textContent = "Initializing MosaicVision video AI...";
  report.textContent = "Analysis in progress...";

  try {
    const result = await analyzeVideo({
      content_id: crypto.randomUUID(),
      file
    }, {
      client: workerClient,
      config: neuralConfig,
      faceConfig,
      profile,
      signal,
      timeoutMs: 180000,
      onProgress: event => {
        if (signal.aborted) return;
        progress.value = event.progress;
        status.textContent = `Video AI: ${event.stage}`;
        progressText.textContent = `${event.completed_frames}/${event.total_frames} frame attempts completed - ${Math.round(event.progress)}%`;
      }
    });

    renderResult(result, profile);

  } catch {
    status.textContent = signal.aborted ? "Analysis cancelled." : "Unexpected video analysis failure.";
    report.textContent = "No completed report is available.";
  } finally {
    controller = null;
    setBusy(false);
  }
});

copyButton.addEventListener("click", async () => {
  if (!reportText) return;
  try {
    await navigator.clipboard.writeText(reportText);
    copyButton.textContent = "Copied";
  } catch {
    copyButton.textContent = "Select report manually";
  }
});

window.addEventListener("pagehide", event => {
  if (!event.persisted) {
    controller?.abort();
    workerClient.dispose();
    releasePreview();
  }
});
