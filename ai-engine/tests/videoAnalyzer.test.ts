import { beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeVideo } from "../src/video/videoAnalyzer";
import type { VideoAnalyzerOptions } from "../src/video/videoAnalyzer";
import type { VideoFrameResult } from "../src/video/videoTypes";
import { VideoFrameExtractor } from "../src/video/frameExtractor";
import { analyzeVideoFrame } from "../src/video/frameAnalyzer";

vi.mock("../src/video/frameExtractor", () => ({
  VideoFrameExtractor: { open: vi.fn() }
}));

vi.mock("../src/video/frameAnalyzer", () => ({
  analyzeVideoFrame: vi.fn()
}));

const openMock = vi.mocked(VideoFrameExtractor.open);
const analyzeMock = vi.mocked(analyzeVideoFrame);
const release = vi.fn();
const close = vi.fn();
const extract = vi.fn();

const file = new Blob(["synthetic video"], { type: "video/webm" });
const input = { content_id: "demo-video", file };

const metadata = {
  duration_ms: 12000,
  width: 1280,
  height: 720,
  mime_type: "video/webm" as const,
  size_bytes: file.size
};

function options(overrides: Partial<VideoAnalyzerOptions> = {}): VideoAnalyzerOptions {
  return {
    client: {} as VideoAnalyzerOptions["client"],
    config: {} as VideoAnalyzerOptions["config"],
    faceConfig: {} as VideoAnalyzerOptions["faceConfig"],
    profile: "quick",
    ...overrides
  };
}

beforeEach(() => {
  vi.resetAllMocks();

  extract.mockImplementation(async (sample: { frame_index: number; timestamp_ms: number }) => ({
    ...sample,
    canvas: {},
    width: 1280,
    height: 720,
    resized: false,
    release
  }));

  openMock.mockResolvedValue({ metadata, extract, close } as unknown as VideoFrameExtractor);

  analyzeMock.mockImplementation(async frame => ({
    frame_index: frame.frame_index,
    timestamp_ms: frame.timestamp_ms,
    status: "success",
    findings: [],
    warnings: []
  }));
});

describe("Video AI analyzer orchestration", () => {
  it("analyzes all Quick samples", async () => {
    const result = await analyzeVideo(input, options());
    expect(result.status).toBe("success");
    expect(result.frames).toHaveLength(4);
    expect(result.coverage.planned_frames).toBe(4);
    expect(result.coverage.analyzed_frames).toBe(4);
  });

  it("analyzes six Smart samples", async () => {
    const result = await analyzeVideo(input, options({ profile: "smart" }));
    expect(result.frames).toHaveLength(6);
  });

  it("analyzes twelve Deep samples", async () => {
    const result = await analyzeVideo(input, options({ profile: "deep" }));
    expect(result.frames).toHaveLength(12);
  });

  it("preserves video metadata", async () => {
    const result = await analyzeVideo(input, options());
    expect(result.metadata).toEqual(metadata);
  });

  it("preserves content identity", async () => {
    const result = await analyzeVideo(input, options());
    expect(result.content_id).toBe("demo-video");
    expect(analyzeMock.mock.calls.every(call => call[1] === "demo-video")).toBe(true);
  });

  it("reuses the same OCR worker client", async () => {
    const config = options();
    await analyzeVideo(input, config);
    expect(analyzeMock.mock.calls.every(call => call[2].client === config.client)).toBe(true);
  });

  it("releases every extracted frame", async () => {
    await analyzeVideo(input, options());
    expect(release).toHaveBeenCalledTimes(4);
  });

  it("closes the decoder after completion", async () => {
    await analyzeVideo(input, options());
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("preserves sampled timestamps", async () => {
    const result = await analyzeVideo(input, options());
    expect(result.coverage.analyzed_timestamps_ms).toEqual([0, 3000, 6000, 9000]);
  });

  it("does not claim complete video or audio coverage", async () => {
    const result = await analyzeVideo(input, options());
    expect(result.coverage.full_video_scanned).toBe(false);
    expect(result.coverage.audio_analyzed).toBe(false);
  });

  it("reports coverage limitations", async () => {
    const result = await analyzeVideo(input, options());
    expect(result.warnings.join(" ")).toMatch(/sampled video frames/);
    expect(result.warnings.join(" ")).toMatch(/audio was not analyzed/);
    expect(result.warnings.join(" ")).toMatch(/location metadata was not analyzed/);
  });

  it("continues after an individual extraction failure", async () => {
    extract.mockRejectedValueOnce(new Error("Extraction failed."));
    const result = await analyzeVideo(input, options());
    expect(result.status).toBe("partial");
    expect(result.frames).toHaveLength(4);
    expect(result.coverage.analyzed_frames).toBe(3);
    expect(release).toHaveBeenCalledTimes(3);
  });

  it("continues after an individual AI failure", async () => {
    analyzeMock.mockRejectedValueOnce(new Error("AI failed."));
    const result = await analyzeVideo(input, options());
    expect(result.status).toBe("partial");
    expect(result.coverage.analyzed_frames).toBe(3);
    expect(release).toHaveBeenCalledTimes(4);
  });

  it("returns an error when all frames fail", async () => {
    analyzeMock.mockRejectedValue(new Error("AI failed."));
    const result = await analyzeVideo(input, options());
    expect(result.status).toBe("error");
    expect(result.coverage.analyzed_frames).toBe(0);
    expect(release).toHaveBeenCalledTimes(4);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("preserves partial frame results", async () => {
    analyzeMock.mockResolvedValueOnce({
      frame_index: 0, timestamp_ms: 0, status: "partial",
      findings: [], warnings: ["Partial OCR coverage."]
    });
    const result = await analyzeVideo(input, options());
    expect(result.status).toBe("partial");
    expect(result.coverage.successful_frames).toBe(3);
    expect(result.warnings).toContain("Partial OCR coverage.");
  });

  it("preserves timestamped privacy findings", async () => {
    const frame: VideoFrameResult = {
      frame_index: 0, timestamp_ms: 0, status: "success", warnings: [],
      findings: [{
        finding_id: "demo-finding", content_id: "demo-video",
        category: "email", display_value: "[Hidden email]",
        confidence: 0.95, severity: "moderate", source: "ocr",
        bounding_box: { x: 0.1, y: 0.2, width: 0.3, height: 0.1 },
        explanation: "Synthetic email finding.",
        recommended_actions: ["mask"], frame_index: 0, timestamp_ms: 0
      }]
    };
    analyzeMock.mockResolvedValueOnce(frame);
    const result = await analyzeVideo(input, options());
    expect(result.findings).toEqual(frame.findings);
  });

  it("rejects an empty content ID", async () => {
    const result = await analyzeVideo({ ...input, content_id: " " }, options());
    expect(result.status).toBe("error");
    expect(openMock).not.toHaveBeenCalled();
  });

  it("rejects unsupported video formats", async () => {
    const result = await analyzeVideo({ ...input, file: new Blob(["test"], { type: "image/png" }) }, options());
    expect(result.status).toBe("error");
    expect(openMock).not.toHaveBeenCalled();
  });

  it("handles decoder initialization failures", async () => {
    openMock.mockRejectedValueOnce(new Error("Decoder failed."));
    const result = await analyzeVideo(input, options());
    expect(result.status).toBe("error");
    expect(result.metadata).toBeNull();
  });

  it("handles cancellation before analysis", async () => {
    const controller = new AbortController();
    controller.abort();
    const result = await analyzeVideo(input, options({ signal: controller.signal }));
    expect(result.status).toBe("cancelled");
    expect(openMock).not.toHaveBeenCalled();
  });

  it("preserves completed frames after cancellation", async () => {
    const controller = new AbortController();
    const result = await analyzeVideo(input, options({
      signal: controller.signal,
      onProgress: progress => {
        if (progress.completed_frames === 1) controller.abort();
      }
    }));
    expect(result.status).toBe("cancelled");
    expect(result.frames).toHaveLength(1);
    expect(release).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("releases the active frame when AI analysis is cancelled", async () => {
    analyzeMock.mockRejectedValueOnce(new DOMException("Cancelled.", "AbortError"));
    const result = await analyzeVideo(input, options());
    expect(result.status).toBe("cancelled");
    expect(release).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("reports bounded and increasing progress", async () => {
    const values: number[] = [];
    await analyzeVideo(input, options({ onProgress: event => values.push(event.progress) }));
    expect(values[0]).toBe(0);
    expect(values.at(-1)).toBe(100);
    expect(values.every(value => value >= 0 && value <= 100)).toBe(true);
    expect(values.every((value, index) => index === 0 || value >= values[index - 1]!)).toBe(true);
  });

  it("isolates progress callback failures", async () => {
    const result = await analyzeVideo(input, options({ onProgress: () => { throw new Error("UI failed."); } }));
    expect(result.status).toBe("success");
  });

  it("handles decoder cleanup failures", async () => {
    close.mockImplementationOnce(() => { throw new Error("Cleanup failed."); });
    const result = await analyzeVideo(input, options());
    expect(result.status).toBe("partial");
    expect(result.warnings.join(" ")).toMatch(/cleanup/);
  });

  it("deduplicates repeated warnings", async () => {
    analyzeMock.mockImplementation(async frame => ({
      frame_index: frame.frame_index, timestamp_ms: frame.timestamp_ms,
      status: "partial", findings: [], warnings: ["Repeated warning."]
    }));
    const result = await analyzeVideo(input, options());
    expect(result.warnings.filter(warning => warning === "Repeated warning.")).toHaveLength(1);
  });

  it("reports nonnegative processing time", async () => {
    const result = await analyzeVideo(input, options());
    expect(result.processing_time_ms).toBeGreaterThanOrEqual(0);
  });
});

describe("Temporal report integration", () => {

  function observedFrame(frameIndex: number, timestamp: number): VideoFrameResult {
    return {
      frame_index: frameIndex,
      timestamp_ms: timestamp,
      status: "success",
      warnings: [],
      findings: [{
        finding_id: `finding-${frameIndex}`,
        content_id: "demo-video",
        category: "email",
        display_value: "[Hidden email]",
        confidence: 0.95,
        severity: "moderate",
        source: "ocr",
        bounding_box: { x: 0.1, y: 0.2, width: 0.3, height: 0.1 },
        explanation: "Synthetic privacy observation.",
        recommended_actions: ["mask"],
        frame_index: frameIndex,
        timestamp_ms: timestamp
      }]
    };
  }

  it("returns empty temporal summaries when no findings exist", async () => {
    const result = await analyzeVideo(input, options());
    expect(result.temporal_summaries).toEqual([]);
  });

  it("generates summaries from multiple sampled frames", async () => {
    analyzeMock.mockImplementation(async frame => observedFrame(frame.frame_index, frame.timestamp_ms));
    const result = await analyzeVideo(input, options());
    expect(result.temporal_summaries).toHaveLength(1);
    expect(result.temporal_summaries[0]?.observation_count).toBe(4);
    expect(result.temporal_summaries[0]?.observed_frame_count).toBe(4);
  });

  it("preserves every original finding", async () => {
    analyzeMock.mockImplementation(async frame => observedFrame(frame.frame_index, frame.timestamp_ms));
    const result = await analyzeVideo(input, options());
    expect(result.findings).toHaveLength(4);
    expect(result.temporal_summaries[0]?.finding_ids).toEqual(result.findings.map(finding => finding.finding_id));
  });

  it("reports correct temporal boundaries", async () => {
    analyzeMock.mockImplementation(async frame => observedFrame(frame.frame_index, frame.timestamp_ms));
    const result = await analyzeVideo(input, options());
    expect(result.temporal_summaries[0]?.first_observed_ms).toBe(0);
    expect(result.temporal_summaries[0]?.last_observed_ms).toBe(9000);
    expect(result.temporal_summaries[0]?.observed_timestamps_ms).toEqual([0, 3000, 6000, 9000]);
  });

  it("does not claim continuous exposure or verified identity", async () => {
    analyzeMock.mockImplementation(async frame => observedFrame(frame.frame_index, frame.timestamp_ms));
    const result = await analyzeVideo(input, options());
    expect(result.temporal_summaries[0]?.continuous_presence_verified).toBe(false);
    expect(result.temporal_summaries[0]?.identity_verified).toBe(false);
  });

  it("preserves temporal summaries after cancellation", async () => {
    const controller = new AbortController();
    analyzeMock.mockImplementation(async frame => observedFrame(frame.frame_index, frame.timestamp_ms));
    const result = await analyzeVideo(input, options({
      signal: controller.signal,
      onProgress: event => {
        if (event.completed_frames === 2) controller.abort();
      }
    }));
    expect(result.status).toBe("cancelled");
    expect(result.findings).toHaveLength(2);
    expect(result.temporal_summaries[0]?.observation_count).toBe(2);
  });

  it("preserves summaries despite individual frame failures", async () => {
    analyzeMock.mockImplementation(async frame => observedFrame(frame.frame_index, frame.timestamp_ms));
    extract.mockRejectedValueOnce(new Error("Synthetic extraction failure."));
    const result = await analyzeVideo(input, options());
    expect(result.status).toBe("partial");
    expect(result.temporal_summaries[0]?.observed_frame_count).toBe(3);
    expect(result.temporal_summaries[0]?.first_observed_ms).toBe(3000);
  });

  it("preserves original findings if temporal consolidation fails", async () => {
    const invalid = observedFrame(0, 0);
    invalid.findings[0]!.confidence = NaN;
    analyzeMock.mockResolvedValueOnce(invalid);
    const result = await analyzeVideo(input, options());
    expect(result.status).toBe("partial");
    expect(result.findings).toHaveLength(1);
    expect(result.temporal_summaries).toEqual([]);
    expect(result.warnings.join(" ")).toMatch(/Temporal privacy summaries could not be generated/);
  });

  it("returns empty summaries when video validation fails", async () => {
    const result = await analyzeVideo({ ...input, content_id: "" }, options());
    expect(result.status).toBe("error");
    expect(result.temporal_summaries).toEqual([]);
  });

});
