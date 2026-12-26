import { describe, expect, it } from "vitest";
import { calculateVideoFrameDimensions } from "../src/video/frameGeometry";
import { VIDEO_LIMITS } from "../src/video/videoConfig";

describe("Video frame geometry", () => {
  it("preserves small video dimensions", () => {
    expect(calculateVideoFrameDimensions(640, 480)).toEqual({ width: 640, height: 480, scale: 1, resized: false });
  });
  it("preserves supported HD dimensions", () => {
    expect(calculateVideoFrameDimensions(1280, 720).resized).toBe(false);
  });
  it("reduces Full HD video frames", () => {
    expect(calculateVideoFrameDimensions(1920, 1080)).toMatchObject({ width: 1280, height: 720, resized: true });
  });
  it("reduces 4K video frames", () => {
    expect(calculateVideoFrameDimensions(3840, 2160)).toMatchObject({ width: 1280, height: 720, resized: true });
  });
  it("supports portrait video", () => {
    expect(calculateVideoFrameDimensions(1080, 1920)).toMatchObject({ width: 720, height: 1280, resized: true });
  });
  it("enforces the frame pixel limit", () => {
    expect(calculateVideoFrameDimensions(1080, 1080)).toMatchObject({ width: 1000, height: 1000, resized: true });
  });
  it("preserves one-pixel dimensions", () => {
    expect(calculateVideoFrameDimensions(1, 1)).toMatchObject({ width: 1, height: 1 });
  });
  it("never enlarges small frames", () => {
    expect(calculateVideoFrameDimensions(320, 240).scale).toBe(1);
  });
  it.each([0, -1, NaN, Infinity, 1.5])("rejects invalid width %s", width => {
    expect(() => calculateVideoFrameDimensions(width, 720)).toThrow(/Invalid video frame dimensions/);
  });
  it.each([0, -1, NaN, Infinity, 1.5])("rejects invalid height %s", height => {
    expect(() => calculateVideoFrameDimensions(1280, height)).toThrow(/Invalid video frame dimensions/);
  });
  it("rejects excessive source dimensions", () => {
    expect(() => calculateVideoFrameDimensions(8193, 100)).toThrow(/resolution/);
  });
  it("rejects excessive source pixels", () => {
    expect(() => calculateVideoFrameDimensions(4000, 4000)).toThrow(/resolution/);
  });
  it.each([[1920, 1080], [1080, 1920], [3840, 2160], [3000, 3000], [8192, 100], [100, 8192]])("enforces processing limits for %s x %s", (width, height) => {
    const result = calculateVideoFrameDimensions(width, height);
    expect(Math.max(result.width, result.height)).toBeLessThanOrEqual(VIDEO_LIMITS.maxFrameDimension);
    expect(result.width * result.height).toBeLessThanOrEqual(VIDEO_LIMITS.maxFramePixels);
    expect(result.width).toBeGreaterThan(0);
    expect(result.height).toBeGreaterThan(0);
  });
});
