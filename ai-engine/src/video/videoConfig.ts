import type { VideoMimeType } from "./videoTypes";
import type { ScanProfileName } from "../scanProfiles";

export const VIDEO_LIMITS = Object.freeze({
  maxDurationMs: 30000,
  maxFileSizeBytes: 50 * 1024 * 1024,
  maxSourceDimension: 8192,
  maxSourcePixels: 12000000,
  maxFrameDimension: 1280,
  maxFramePixels: 1000000,
  maxSampledFrames: 30,
  metadataTimeoutMs: 15000,
  frameSeekTimeoutMs: 10000
});

export const SUPPORTED_VIDEO_TYPES: readonly VideoMimeType[] = Object.freeze([
  "video/mp4",
  "video/webm"
 ]);

export const DEFAULT_VIDEO_PROFILE: ScanProfileName = "quick";

export const VIDEO_SAMPLE_INTERVALS_MS: Readonly<Record<ScanProfileName, number>> = Object.freeze({
  quick: 3000,
  smart: 2000,
  deep: 1000
});
