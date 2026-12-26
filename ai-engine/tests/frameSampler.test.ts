import { describe, expect, it } from "vitest";
import { createVideoSamplingPlan } from "../src/video/frameSampler";
import { VIDEO_LIMITS } from "../src/video/videoConfig";
import type { ScanProfileName } from "../src/scanProfiles";

describe("Video frame sampling", () => {
  it("uses Quick mode by default", () => {
    expect(createVideoSamplingPlan(10000).profile).toBe("quick");
  });
  it("creates 10 samples for a 30-second Quick scan", () => {
    expect(createVideoSamplingPlan(30000, "quick").sample_count).toBe(10);
  });
  it("creates 15 samples for a 30-second Smart scan", () => {
    expect(createVideoSamplingPlan(30000, "smart").sample_count).toBe(15);
  });
  it("creates 30 samples for a 30-second Deep scan", () => {
    expect(createVideoSamplingPlan(30000, "deep").sample_count).toBe(30);
  });
  it("includes the first frame", () => {
    expect(createVideoSamplingPlan(10000).samples[0]?.timestamp_ms).toBe(0);
  });
  it("samples short videos at least once", () => {
    expect(createVideoSamplingPlan(100).sample_count).toBe(1);
  });
  it("supports fractional millisecond durations", () => {
    expect(createVideoSamplingPlan(0.5).samples).toEqual([{ frame_index: 0, timestamp_ms: 0 }]);
  });
  it("creates sequential frame indices", () => {
    const plan = createVideoSamplingPlan(30000, "quick");
    expect(plan.samples.map(sample => sample.frame_index)).toEqual(Array.from({ length: 10 }, (_, index) => index));
  });
  it("distributes samples uniformly", () => {
    const plan = createVideoSamplingPlan(10000, "quick");
    expect(plan.samples.map(sample => sample.timestamp_ms)).toEqual([0, 2500, 5000, 7500]);
  });
  it("reports the target and actual intervals", () => {
    const plan = createVideoSamplingPlan(10000, "quick");
    expect(plan.target_interval_ms).toBe(3000);
    expect(plan.actual_interval_ms).toBe(2500);
  });
  it("does not claim full video coverage", () => {
    expect(createVideoSamplingPlan(30000, "deep").full_video_scanned).toBe(false);
  });
  it("reports the sampling strategy", () => {
    expect(createVideoSamplingPlan(10000).strategy).toBe("uniform_sampling");
  });
  it.each([0, -1, NaN, Infinity, 30001])("rejects invalid duration %s", duration => {
    expect(() => createVideoSamplingPlan(duration)).toThrow(/Invalid video sampling duration/);
  });
  it.each(["invalid", "toString", "__proto__"])("rejects invalid profile %s", profile => {
    expect(() => createVideoSamplingPlan(10000, profile as ScanProfileName)).toThrow(/Invalid video sampling profile/);
  });
  it.each(["quick", "smart", "deep"] as const)("keeps %s timestamps inside video duration", profile => {
    const plan = createVideoSamplingPlan(30000, profile);
    expect(plan.samples.every(sample => sample.timestamp_ms >= 0 && sample.timestamp_ms < plan.duration_ms)).toBe(true);
  });
  it.each(["quick", "smart", "deep"] as const)("keeps %s samples strictly increasing", profile => {
    const plan = createVideoSamplingPlan(12345, profile);
    expect(plan.samples.every((sample, index) => index === 0 || sample.timestamp_ms > plan.samples[index - 1]!.timestamp_ms)).toBe(true);
  });
  it("never exceeds the configured sample limit", () => {
    for (const profile of ["quick", "smart", "deep"] as const) {
      for (let duration = 1; duration <= 30000; duration += 137) {
        expect(createVideoSamplingPlan(duration, profile).sample_count).toBeLessThanOrEqual(VIDEO_LIMITS.maxSampledFrames);
      }
    }
  });
  it("returns independent sampling plans", () => {
    const first = createVideoSamplingPlan(10000);
    first.samples.length = 0;
    expect(createVideoSamplingPlan(10000).sample_count).toBe(4);
  });
});
