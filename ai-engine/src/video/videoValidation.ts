import { VIDEO_LIMITS, SUPPORTED_VIDEO_TYPES } from "./videoConfig";
import type { VideoMimeType, VideoMetadata } from "./videoTypes";

export type VideoValidationErrorCode =
  | "EMPTY_FILE"
  | "INVALID_FILE_SIZE"
  | "FILE_TOO_LARGE"
  | "UNSUPPORTED_FORMAT"
  | "INVALID_DURATION"
  | "DURATION_TOO_LONG"
  | "INVALID_DIMENSIONS"
  | "RESOLUTION_TOO_LARGE";

export class VideoValidationError extends Error {
  constructor(public readonly code: VideoValidationErrorCode, message: string) {
    super(message);
    this.name = "VideoValidationError";
  }
}

export interface VideoFileInfo {
  size: number;
  type: string;
}

export function validateVideoFile(file: VideoFileInfo): VideoMimeType {
  if (!Number.isSafeInteger(file.size) || file.size < 0) {
    throw new VideoValidationError("INVALID_FILE_SIZE", "Invalid video file size.");
  }
  if (file.size === 0) {
    throw new VideoValidationError("EMPTY_FILE", "The selected video is empty.");
  }
  if (file.size > VIDEO_LIMITS.maxFileSizeBytes) {
    throw new VideoValidationError("FILE_TOO_LARGE", "The video exceeds the supported file size limit.");
  }
  const mimeType = file.type.trim().toLowerCase();
  if (!SUPPORTED_VIDEO_TYPES.some(type => type === mimeType)) {
    throw new VideoValidationError("UNSUPPORTED_FORMAT", "Only supported MP4 and WebM videos are accepted.");
  }
  return mimeType as VideoMimeType;
}

export function validateVideoMetadata(metadata: VideoMetadata): void {
  validateVideoFile({ size: metadata.size_bytes, type: metadata.mime_type });
  if (!Number.isFinite(metadata.duration_ms) || metadata.duration_ms <= 0) {
    throw new VideoValidationError("INVALID_DURATION", "The video duration is invalid or unavailable.");
  }
  if (metadata.duration_ms > VIDEO_LIMITS.maxDurationMs) {
    throw new VideoValidationError("DURATION_TOO_LONG", "The video exceeds the supported duration limit.");
  }
  if (!Number.isSafeInteger(metadata.width) || !Number.isSafeInteger(metadata.height) || metadata.width <= 0 || metadata.height <= 0) {
    throw new VideoValidationError("INVALID_DIMENSIONS", "The video dimensions are invalid.");
  }
  if (metadata.width > VIDEO_LIMITS.maxSourceDimension || metadata.height > VIDEO_LIMITS.maxSourceDimension || metadata.width * metadata.height > VIDEO_LIMITS.maxSourcePixels) {
    throw new VideoValidationError("RESOLUTION_TOO_LARGE", "The video resolution exceeds the supported processing limits.");
  }
}
