import { VideoFrameExtractor } from "../src/video/frameExtractor";
import { createVideoSamplingPlan } from "../src/video/frameSampler";
import type { ScanProfileName } from "../src/scanProfiles";

const fileInput = document.querySelector<HTMLInputElement>("#video-file")!;
const profileInput = document.querySelector<HTMLSelectElement>("#profile")!;
const extractButton = document.querySelector<HTMLButtonElement>("#extract")!;
const cancelButton = document.querySelector<HTMLButtonElement>("#cancel")!;
const status = document.querySelector<HTMLParagraphElement>("#status")!;
const progress = document.querySelector<HTMLProgressElement>("#progress")!;
const report = document.querySelector<HTMLPreElement>("#report")!;
const frames = document.querySelector<HTMLDivElement>("#frames")!;

let controller: AbortController | null = null;

cancelButton.addEventListener("click", () => controller?.abort());

extractButton.addEventListener("click", async () => {
  const file = fileInput.files?.[0];
  if (!file || controller) return;

  controller = new AbortController();
  const signal = controller.signal;
  let extractor: VideoFrameExtractor | undefined;
  const startedAt = performance.now();
  const results: object[] = [];

  extractButton.disabled = true;
  cancelButton.disabled = false;
  fileInput.disabled = true;
  profileInput.disabled = true;
  frames.replaceChildren();
  progress.value = 0;
  report.textContent = "Processing...";
  status.textContent = "Opening video locally...";

  try {
    extractor = await VideoFrameExtractor.open(file, signal);
    const plan = createVideoSamplingPlan(extractor.metadata.duration_ms, profileInput.value as ScanProfileName);

    for (const sample of plan.samples) {
      status.textContent = `Extracting frame ${sample.frame_index + 1} of ${plan.sample_count}`;
      const frame = await extractor.extract(sample, signal);

      try {
        const preview = document.createElement("canvas");
        preview.width = Math.min(320, frame.width);
        preview.height = Math.max(1, Math.round(frame.height * preview.width / frame.width));
        const context = preview.getContext("2d");
        if (!context) throw new Error("Preview canvas unavailable.");
        context.drawImage(frame.canvas, 0, 0, preview.width, preview.height);

        const figure = document.createElement("figure");
        const caption = document.createElement("figcaption");
        caption.textContent = `Frame ${frame.frame_index + 1} - ${(frame.timestamp_ms / 1000).toFixed(3)} seconds`;
        figure.append(preview, caption);
        frames.append(figure);

        results.push({
          frame_index: frame.frame_index,
          requested_timestamp_ms: sample.timestamp_ms,
          actual_timestamp_ms: frame.timestamp_ms,
          timestamp_difference_ms: Math.abs(frame.timestamp_ms - sample.timestamp_ms),
          width: frame.width,
          height: frame.height,
          resized: frame.resized
        });
      } finally {
        frame.release();
      }

      progress.value = results.length / plan.sample_count * 100;
    }

    report.textContent = JSON.stringify({
      status: "success",
      metadata: extractor.metadata,
      sampling_plan: plan,
      extracted_frames: results.length,
      processing_time_ms: Math.round(performance.now() - startedAt),
      full_video_scanned: false,
      audio_analyzed: false,
      frames: results
    }, null, 2);

    status.textContent = "Frame extraction completed successfully.";
  } catch (error) {
    status.textContent = signal.aborted ? "Extraction cancelled." : "Extraction failed.";
    report.textContent = JSON.stringify({
      status: signal.aborted ? "cancelled" : "error",
      message: error instanceof Error ? error.message : String(error),
      extracted_frames: results.length,
      frames: results
    }, null, 2);
  } finally {
    try {
      extractor?.close();
    } finally {
      controller = null;
      extractButton.disabled = false;
      cancelButton.disabled = true;
      fileInput.disabled = false;
      profileInput.disabled = false;
    }
  }
});
