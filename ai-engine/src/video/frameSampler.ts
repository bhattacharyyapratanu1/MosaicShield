import { VIDEO_LIMITS, VIDEO_SAMPLE_INTERVALS_MS, DEFAULT_VIDEO_PROFILE } from "./videoConfig";
import type { ScanProfileName } from "../scanProfiles";

export interface VideoFrameSample {
  frame_index: number;
  timestamp_ms: number;
}

export interface VideoSamplingPlan {
  profile: ScanProfileName;
  duration_ms: number;
  target_interval_ms: number;
  actual_interval_ms: number;
  sample_count: number;
  samples: VideoFrameSample[];
  strategy: "uniform_sampling";
  full_video_scanned: false;
}

export function createVideoSamplingPlan(durationMs: number, profile: ScanProfileName = DEFAULT_VIDEO_PROFILE): VideoSamplingPlan {
  if (!Number.isFinite(durationMs) || durationMs <= 0 || durationMs > VIDEO_LIMITS.maxDurationMs) {
    throw new Error("Invalid video sampling duration.");
  }

  if (!Object.prototype.hasOwnProperty.call(VIDEO_SAMPLE_INTERVALS_MS, profile)) {
    throw new Error("Invalid video sampling profile.");
  }

  const targetInterval = VIDEO_SAMPLE_INTERVALS_MS[profile];
  const sampleCount = Math.max(1, Math.min(VIDEO_LIMITS.maxSampledFrames, Math.ceil(durationMs / targetInterval)));
  const actualInterval = durationMs / sampleCount;

  const samples: VideoFrameSample[] = Array.from({ length: sampleCount }, (_, index) => ({
    frame_index: index,
    timestamp_ms: index * actualInterval
  }));

  return {
    profile,
    duration_ms: durationMs,
    target_interval_ms: targetInterval,
    actual_interval_ms: actualInterval,
    sample_count: samples.length,
    samples,
    strategy: "uniform_sampling",
    full_video_scanned: false
  };
}
