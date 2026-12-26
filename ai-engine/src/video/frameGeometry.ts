import { VIDEO_LIMITS } from "./videoConfig";
import { calculateScanDimensions } from "../scanProfiles";

export interface VideoFrameDimensions {
  width: number;
  height: number;
  scale: number;
  resized: boolean;
}

export function calculateVideoFrameDimensions(width: number, height: number): VideoFrameDimensions {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) {
    throw new Error("Invalid video frame dimensions.");
  }

  if (width > VIDEO_LIMITS.maxSourceDimension || height > VIDEO_LIMITS.maxSourceDimension || width * height > VIDEO_LIMITS.maxSourcePixels) {
    throw new Error("Video source resolution exceeds processing limits.");
  }

  return calculateScanDimensions(width, height, {
    name: "quick",
    angles: [0],
    maxImageDimension: VIDEO_LIMITS.maxFrameDimension,
    maxImagePixels: VIDEO_LIMITS.maxFramePixels
  });
}
