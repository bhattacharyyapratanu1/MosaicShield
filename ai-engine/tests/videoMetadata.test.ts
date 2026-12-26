import { describe, expect, it } from "vitest";
import { buildVideoMetadata, checkVideoCancellation, extractVideoMetadata } from "../src/video/videoMetadata";

const mp4 = new Blob(["synthetic-test-data"], { type: "video/mp4" });
const webm = new Blob(["synthetic-test-data"], { type: "video/webm" });

describe("Video metadata construction", () => {
  it("constructs valid MP4 metadata", () => {
    expect(buildVideoMetadata(mp4, 10, 1920, 1080)).toEqual({
      duration_ms: 10000, width: 1920, height: 1080, mime_type: "video/mp4", size_bytes: mp4.size
    });
  });
  it("supports WebM metadata", () => {
    expect(buildVideoMetadata(webm, 5, 1280, 720).mime_type).toBe("video/webm");
  });
  it("converts seconds to milliseconds", () => {
    expect(buildVideoMetadata(mp4, 1.25, 640, 480).duration_ms).toBe(1250);
  });
  it("preserves fractional millisecond duration", () => {
    expect(buildVideoMetadata(mp4, 0.0005, 640, 480).duration_ms).toBeCloseTo(0.5);
  });
  it("accepts exactly 30 seconds", () => {
    expect(buildVideoMetadata(mp4, 30, 1920, 1080).duration_ms).toBe(30000);
  });
  it("rejects duration above 30 seconds", () => {
    expect(() => buildVideoMetadata(mp4, 30.0001, 1920, 1080)).toThrow(/duration limit/);
  });
  it.each([0, -1, NaN, Infinity])("rejects invalid duration %s", duration => {
    expect(() => buildVideoMetadata(mp4, duration, 640, 480)).toThrow(/duration/);
  });
  it("rejects invalid dimensions", () => {
    expect(() => buildVideoMetadata(mp4, 5, 0, 480)).toThrow(/dimensions/);
  });
  it("rejects excessive resolution", () => {
    expect(() => buildVideoMetadata(mp4, 5, 4000, 4000)).toThrow(/resolution/);
  });
  it("rejects unsupported MIME type", () => {
    const file = new Blob(["test"], { type: "image/png" });
    expect(() => buildVideoMetadata(file, 5, 640, 480)).toThrow(/MP4 and WebM/);
  });
  it("rejects empty files", () => {
    const file = new Blob([], { type: "video/mp4" });
    expect(() => buildVideoMetadata(file, 5, 640, 480)).toThrow(/empty/);
  });
});

describe("Video cancellation and environment", () => {
  it("accepts missing cancellation signal", () => {
    expect(() => checkVideoCancellation()).not.toThrow();
  });
  it("accepts an active signal", () => {
    expect(() => checkVideoCancellation(new AbortController().signal)).not.toThrow();
  });
  it("rejects an aborted signal", () => {
    const controller = new AbortController();
    controller.abort();
    expect(() => checkVideoCancellation(controller.signal)).toThrow(/cancelled/);
  });
  it("rejects pre-cancelled metadata extraction", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(extractVideoMetadata(mp4, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  });
  it("rejects unsupported files before browser access", async () => {
    await expect(extractVideoMetadata(new Blob(["test"], { type: "image/png" }))).rejects.toMatchObject({ code: "UNSUPPORTED_FORMAT" });
  });
  it("requires a browser for actual metadata extraction", async () => {
    await expect(extractVideoMetadata(mp4)).rejects.toThrow(/browser environment/);
  });
});
