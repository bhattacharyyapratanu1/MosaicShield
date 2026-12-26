import { analyzeImageAdvanced } from "../advancedAnalyzer";
import type { AdvancedImageAnalysisOptions } from "../advancedAnalyzer";
import type { ImageAnalysisInput } from "../analyzer";
import type { ExtractedVideoFrame } from "./frameExtractor";
import type { VideoFrameResult } from "./videoTypes";
import { checkVideoCancellation } from "./videoMetadata";

export interface VideoFrameAnalysisOptions extends Omit<AdvancedImageAnalysisOptions, "canvas" | "profiler"> {
  faceConfig: NonNullable<ImageAnalysisInput["faceDetection"]>["config"];
}

export async function analyzeVideoFrame(
  frame: ExtractedVideoFrame,
  contentId: string,
  options: VideoFrameAnalysisOptions
): Promise<VideoFrameResult> {
  checkVideoCancellation(options.signal);

  if (!contentId.trim()) {
    throw new Error("Video content ID is required.");
  }

  if (!Number.isSafeInteger(frame.frame_index) || frame.frame_index < 0) {
    throw new Error("Invalid video frame index.");
  }

  if (!Number.isFinite(frame.timestamp_ms) || frame.timestamp_ms < 0) {
    throw new Error("Invalid video frame timestamp.");
  }

  if (!Number.isSafeInteger(frame.width) || !Number.isSafeInteger(frame.height) || frame.width <= 0 || frame.height <= 0 || frame.canvas.width !== frame.width || frame.canvas.height !== frame.height) {
    throw new Error("Invalid or released video frame.");
  }

  const context = frame.canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Video frame pixels are unavailable.");

  const pixels = context.getImageData(0, 0, frame.width, frame.height).data;

  checkVideoCancellation(options.signal);

  const result = await analyzeImageAdvanced(
    {
      content_id: contentId,
      image: frame.canvas,
      dimensions: { width: frame.width, height: frame.height },
      metadataMode: "video_frame",
      pixels,
      faceDetection: {
        canvas: frame.canvas,
        config: options.faceConfig
      }
    },
    {
      client: options.client,
      config: options.config,
      canvas: frame.canvas,
      profile: options.profile ?? "quick",
      signal: options.signal,
      timeoutMs: options.timeoutMs,
      onProgress: options.onProgress
    }
  );

  checkVideoCancellation(options.signal);

  const warnings = [...result.warnings];

  if (frame.resized) {
    warnings.push("Video frame resolution was reduced. Small or distant details may be missed.");
  }

  return {
    frame_index: frame.frame_index,
    timestamp_ms: frame.timestamp_ms,
    status: result.status === "success" && warnings.length > 0 ? "partial" : result.status,
    findings: result.findings.map(finding => ({
      ...finding,
      content_id: contentId,
      frame_index: frame.frame_index,
      timestamp_ms: frame.timestamp_ms,
    })),
    warnings: [...new Set(warnings)]
  };
}
