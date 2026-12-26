import { describe, expect, it } from "vitest";
import { summarizeTemporalFindings } from "../src/video/temporalFindings";
import type { VideoFrameFinding } from "../src/video/videoTypes";

function finding(overrides: Partial<VideoFrameFinding> = {}): VideoFrameFinding {
  return {
    finding_id: "finding-1",
    content_id: "video-1",
    category: "email",
    display_value: "[Hidden email]",
    confidence: 0.85,
    severity: "moderate",
    source: "ocr",
    bounding_box: { x: 0.1, y: 0.2, width: 0.3, height: 0.1 },
    explanation: "Synthetic privacy observation.",
    recommended_actions: ["mask"],
    frame_index: 0,
    timestamp_ms: 0,
    ...overrides
  };
}

describe("Temporal privacy intelligence", () => {
  it("returns no summaries for empty input", () => {
    expect(summarizeTemporalFindings([])).toEqual([]);
  });

  it("summarizes a single observation", () => {
    const result = summarizeTemporalFindings([finding()]);
    expect(result).toHaveLength(1);
    expect(result[0]?.observation_count).toBe(1);
    expect(result[0]?.observed_frame_count).toBe(1);
  });

  it("groups observations by category", () => {
    const result = summarizeTemporalFindings([
      finding(),
      finding({ finding_id: "finding-2", frame_index: 1, timestamp_ms: 3000 })
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]?.observation_count).toBe(2);
  });

  it("keeps different categories separate", () => {
    const result = summarizeTemporalFindings([
      finding(),
      finding({ finding_id: "finding-2", category: "face" })
    ]);
    expect(result).toHaveLength(2);
  });

  it("keeps different videos separate", () => {
    const result = summarizeTemporalFindings([
      finding(),
      finding({ finding_id: "finding-2", content_id: "video-2" })
    ]);
    expect(result).toHaveLength(2);
  });

  it("sorts timestamps chronologically", () => {
    const result = summarizeTemporalFindings([
      finding({ finding_id: "finding-3", frame_index: 2, timestamp_ms: 6000 }),
      finding(),
      finding({ finding_id: "finding-2", frame_index: 1, timestamp_ms: 3000 })
    ]);
    expect(result[0]?.observed_timestamps_ms).toEqual([0, 3000, 6000]);
  });

  it("sorts frame indices", () => {
    const result = summarizeTemporalFindings([
      finding({ frame_index: 3, timestamp_ms: 9000 }),
      finding({ finding_id: "finding-2", frame_index: 1, timestamp_ms: 3000 })
    ]);
    expect(result[0]?.observed_frame_indices).toEqual([1, 3]);
  });

  it("preserves the first observed timestamp", () => {
    const result = summarizeTemporalFindings([
      finding({ timestamp_ms: 6000, frame_index: 2 }),
      finding({ finding_id: "finding-2", timestamp_ms: 3000, frame_index: 1 })
    ]);
    expect(result[0]?.first_observed_ms).toBe(3000);
  });

  it("preserves the last observed timestamp", () => {
    const result = summarizeTemporalFindings([
      finding(),
      finding({ finding_id: "finding-2", timestamp_ms: 9000, frame_index: 3 })
    ]);
    expect(result[0]?.last_observed_ms).toBe(9000);
  });

  it("counts multiple findings in the same frame", () => {
    const result = summarizeTemporalFindings([
      finding(),
      finding({ finding_id: "finding-2" })
    ]);
    expect(result[0]?.observation_count).toBe(2);
    expect(result[0]?.observed_frame_count).toBe(1);
  });

  it("deduplicates observed timestamps", () => {
    const result = summarizeTemporalFindings([
      finding(),
      finding({ finding_id: "finding-2" })
    ]);
    expect(result[0]?.observed_timestamps_ms).toEqual([0]);
  });

  it("preserves original finding references", () => {
    const result = summarizeTemporalFindings([
      finding(),
      finding({ finding_id: "finding-2" })
    ]);
    expect(result[0]?.finding_ids).toEqual(["finding-1", "finding-2"]);
  });

  it("deduplicates finding references", () => {
    const result = summarizeTemporalFindings([finding(), finding()]);
    expect(result[0]?.finding_ids).toEqual(["finding-1"]);
  });

  it("preserves the highest severity", () => {
    const result = summarizeTemporalFindings([
      finding({ severity: "low" }),
      finding({ finding_id: "finding-2", severity: "critical" }),
      finding({ finding_id: "finding-3", severity: "high" })
    ]);
    expect(result[0]?.highest_severity).toBe("critical");
  });

  it("preserves maximum individual confidence", () => {
    const result = summarizeTemporalFindings([
      finding({ confidence: 0.4 }),
      finding({ finding_id: "finding-2", confidence: 0.95 })
    ]);
    expect(result[0]?.maximum_confidence).toBe(0.95);
  });

  it("prioritizes higher severity categories", () => {
    const result = summarizeTemporalFindings([
      finding({ severity: "low" }),
      finding({ finding_id: "finding-2", category: "identity_document", severity: "critical" })
    ]);
    expect(result[0]?.category).toBe("identity_document");
  });

  it("prioritizes earlier observations at equal severity", () => {
    const result = summarizeTemporalFindings([
      finding({ timestamp_ms: 6000, frame_index: 2 }),
      finding({ finding_id: "finding-2", category: "face" })
    ]);
    expect(result[0]?.category).toBe("face");
  });

  it("does not claim continuous presence", () => {
    const result = summarizeTemporalFindings([
      finding(),
      finding({ finding_id: "finding-2", frame_index: 3, timestamp_ms: 9000 })
    ]);
    expect(result[0]?.continuous_presence_verified).toBe(false);
  });

  it("does not infer identity from masked values", () => {
    const result = summarizeTemporalFindings([
      finding(),
      finding({ finding_id: "finding-2", frame_index: 1, timestamp_ms: 3000 })
    ]);
    expect(result[0]?.identity_verified).toBe(false);
    expect(result[0]?.observation_count).toBe(2);
  });

  it("does not expose sensitive values in summaries", () => {
    const result = summarizeTemporalFindings([finding()]);
    expect(result[0]).not.toHaveProperty("display_value");
    expect(result[0]).not.toHaveProperty("bounding_box");
  });

  it("does not mutate original findings", () => {
    const input = [finding({ timestamp_ms: 6000, frame_index: 2 }), finding({ finding_id: "finding-2" })];
    const original = structuredClone(input);
    summarizeTemporalFindings(input);
    expect(input).toEqual(original);
  });

  it("rejects empty content IDs", () => {
    expect(() => summarizeTemporalFindings([finding({ content_id: " " })])).toThrow(/identity/);
  });

  it("rejects empty finding IDs", () => {
    expect(() => summarizeTemporalFindings([finding({ finding_id: "" })])).toThrow(/identity/);
  });

  it.each([-1, 1.5, NaN, Infinity])("rejects invalid frame index %s", frame_index => {
    expect(() => summarizeTemporalFindings([finding({ frame_index })])).toThrow(/frame index/);
  });

  it.each([-1, NaN, Infinity])("rejects invalid timestamp %s", timestamp_ms => {
    expect(() => summarizeTemporalFindings([finding({ timestamp_ms })])).toThrow(/timestamp/);
  });

  it.each([-0.1, 1.1, NaN, Infinity])("rejects invalid confidence %s", confidence => {
    expect(() => summarizeTemporalFindings([finding({ confidence })])).toThrow(/confidence/);
  });

  it.each([0, 1])("accepts confidence boundary %s", confidence => {
    const result = summarizeTemporalFindings([finding({ confidence })]);
    expect(result[0]?.maximum_confidence).toBe(confidence);
  });

  it("accepts fractional timestamps", () => {
    const result = summarizeTemporalFindings([finding({ timestamp_ms: 2977.55 })]);
    expect(result[0]?.first_observed_ms).toBe(2977.55);
  });

  it("rejects invalid severity", () => {
    expect(() => summarizeTemporalFindings([finding({ severity: "invalid" as VideoFrameFinding["severity"] })])).toThrow(/severity/);
  });
});
