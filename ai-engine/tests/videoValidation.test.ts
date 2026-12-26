import { describe, expect, it } from "vitest";
import { validateVideoFile, validateVideoMetadata, VideoValidationError } from "../src/video/videoValidation";
import { VIDEO_LIMITS } from "../src/video/videoConfig";
import type { VideoMetadata } from "../src/video/videoTypes";

const validMetadata: VideoMetadata = {
  duration_ms: 10000,
  width: 1920,
  height: 1080,
  mime_type: "video/mp4",
  size_bytes: 1024
};

describe("Video file validation", () => {
  it("accepts MP4", () => {
    expect(validateVideoFile({ size: 1024, type: "video/mp4" })).toBe("video/mp4");
  });
  it("accepts WebM", () => {
    expect(validateVideoFile({ size: 1024, type: "video/webm" })).toBe("video/webm");
  });
  it("normalizes MIME type", () => {
    expect(validateVideoFile({ size: 1024, type: " VIDEO/MP4 " })).toBe("video/mp4");
  });
  it.each(["image/png", "video/avi", "application/octet-stream", ""])("rejects unsupported MIME type %s", type => {
    expect(() => validateVideoFile({ size: 1024, type })).toThrow(VideoValidationError);
  });
  it("rejects empty files", () => {
    expect(() => validateVideoFile({ size: 0, type: "video/mp4" })).toThrow(/empty/);
  });
  it.each([-1, NaN, Infinity, 1.5])("rejects invalid file size %s", size => {
    expect(() => validateVideoFile({ size, type: "video/mp4" })).toThrow(/Invalid video file size/);
  });
  it("accepts the exact file size limit", () => {
    expect(validateVideoFile({ size: VIDEO_LIMITS.maxFileSizeBytes, type: "video/mp4" })).toBe("video/mp4");
  });
  it("rejects oversized files", () => {
    expect(() => validateVideoFile({ size: VIDEO_LIMITS.maxFileSizeBytes + 1, type: "video/mp4" })).toThrow(/file size limit/);
  });
});

describe("Video metadata validation", () => {
  it("accepts valid metadata", () => {
    expect(() => validateVideoMetadata(validMetadata)).not.toThrow();
  });
  it("accepts the exact duration limit", () => {
    expect(() => validateVideoMetadata({ ...validMetadata, duration_ms: 30000 })).not.toThrow();
  });
  it("rejects excessive duration", () => {
    expect(() => validateVideoMetadata({ ...validMetadata, duration_ms: 30001 })).toThrow(/duration limit/);
  });
  it.each([0, -1, NaN, Infinity])("rejects invalid duration %s", duration_ms => {
    expect(() => validateVideoMetadata({ ...validMetadata, duration_ms })).toThrow(/duration is invalid/);
  });
  it.each([0, -1, NaN, Infinity, 1.5])("rejects invalid width %s", width => {
    expect(() => validateVideoMetadata({ ...validMetadata, width })).toThrow(/dimensions are invalid/);
  });
  it.each([0, -1, NaN, Infinity, 1.5])("rejects invalid height %s", height => {
    expect(() => validateVideoMetadata({ ...validMetadata, height })).toThrow(/dimensions are invalid/);
  });
  it("rejects excessive source width", () => {
    expect(() => validateVideoMetadata({ ...validMetadata, width: 8193, height: 100 })).toThrow(/resolution/);
  });
  it("rejects excessive source height", () => {
    expect(() => validateVideoMetadata({ ...validMetadata, width: 100, height: 8193 })).toThrow(/resolution/);
  });
  it("rejects excessive total pixels", () => {
    expect(() => validateVideoMetadata({ ...validMetadata, width: 4000, height: 4000 })).toThrow(/resolution/);
  });
  it("accepts 4K video dimensions", () => {
    expect(() => validateVideoMetadata({ ...validMetadata, width: 3840, height: 2160 })).not.toThrow();
  });
  it("accepts the exact pixel limit", () => {
    expect(() => validateVideoMetadata({ ...validMetadata, width: 4000, height: 3000 })).not.toThrow();
  });
  it("revalidates file size", () => {
    expect(() => validateVideoMetadata({ ...validMetadata, size_bytes: 0 })).toThrow(/empty/);
  });
  it("provides a structured error code", () => {
    try {
      validateVideoFile({ size: 0, type: "video/mp4" });
      throw new Error("Expected validation failure.");
    } catch (error) {
      expect(error).toBeInstanceOf(VideoValidationError);
      expect(error).toMatchObject({ code: "EMPTY_FILE" });
    }
  });
});
