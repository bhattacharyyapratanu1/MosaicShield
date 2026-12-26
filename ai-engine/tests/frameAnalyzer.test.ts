import { beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeVideoFrame } from "../src/video/frameAnalyzer";
import type { VideoFrameAnalysisOptions } from "../src/video/frameAnalyzer";
import type { ExtractedVideoFrame } from "../src/video/frameExtractor";
import { analyzeImageAdvanced } from "../src/advancedAnalyzer";
import type { PrivacyFinding } from "../src/types";

vi.mock("../src/advancedAnalyzer", () => ({
  analyzeImageAdvanced: vi.fn()
}));

const analyzeMock = vi.mocked(analyzeImageAdvanced);
const pixels = new Uint8ClampedArray(4 * 4 * 4);
const getImageData = vi.fn();
const getContext = vi.fn();
const release = vi.fn();

const finding: PrivacyFinding = {
  finding_id: "finding-1",
  content_id: "demo-video",
  category: "email",
  display_value: "[Hidden email]",
  confidence: 0.95,
  severity: "moderate",
  source: "ocr",
  bounding_box: { x: 0.1, y: 0.2, width: 0.3, height: 0.1 },
  explanation: "Synthetic email finding.",
  recommended_actions: ["mask"]
};

function frame(overrides: Partial<ExtractedVideoFrame> = {}): ExtractedVideoFrame {
  return {
    frame_index: 2,
    timestamp_ms: 6000,
    canvas: { width: 4, height: 4, getContext } as unknown as HTMLCanvasElement,
    width: 4,
    height: 4,
    resized: false,
    release,
    ...overrides
  };
}

function options(overrides: Partial<VideoFrameAnalysisOptions> = {}): VideoFrameAnalysisOptions {
  return {
    client: {} as VideoFrameAnalysisOptions["client"],
    config: {} as VideoFrameAnalysisOptions["config"],
    faceConfig: {} as VideoFrameAnalysisOptions["faceConfig"],
    ...overrides
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  getImageData.mockReturnValue({ data: pixels });
  getContext.mockReturnValue({ getImageData });
  analyzeMock.mockResolvedValue({
    content_id: "demo-video",
    status: "success",
    findings: [finding],
    warnings: []
  });
});

describe("Video frame AI integration", () => {
  it("returns a successful frame analysis", async () => {
    const result = await analyzeVideoFrame(frame(), "demo-video", options());
    expect(result.status).toBe("success");
  });

  it("preserves the frame index", async () => {
    const result = await analyzeVideoFrame(frame(), "demo-video", options());
    expect(result.frame_index).toBe(2);
    expect(result.findings[0]?.frame_index).toBe(2);
  });

  it("preserves the frame timestamp", async () => {
    const result = await analyzeVideoFrame(frame(), "demo-video", options());
    expect(result.timestamp_ms).toBe(6000);
    expect(result.findings[0]?.timestamp_ms).toBe(6000);
  });

  it("preserves normalized protective coordinates", async () => {
    const result = await analyzeVideoFrame(frame(), "demo-video", options());
    expect(result.findings[0]?.bounding_box).toEqual(finding.bounding_box);
  });

  it("preserves masked sensitive values", async () => {
    const result = await analyzeVideoFrame(frame(), "demo-video", options());
    expect(result.findings[0]?.display_value).toBe("[Hidden email]");
  });

  it("preserves video content identity", async () => {
    const result = await analyzeVideoFrame(frame(), "another-video", options());
    expect(result.findings[0]?.content_id).toBe("another-video");
  });

  it("passes the correct metadata mode", async () => {
    await analyzeVideoFrame(frame(), "demo-video", options());
    expect(analyzeMock.mock.calls[0]?.[0].metadataMode).toBe("video_frame");
  });

  it("passes RGBA pixels to the AI engine", async () => {
    await analyzeVideoFrame(frame(), "demo-video", options());
    expect(analyzeMock.mock.calls[0]?.[0].pixels).toBe(pixels);
    expect(getImageData).toHaveBeenCalledWith(0, 0, 4, 4);
  });

  it("enables face detection", async () => {
    const config = options();
    const inputFrame = frame();
    await analyzeVideoFrame(inputFrame, "demo-video", config);
    expect(analyzeMock.mock.calls[0]?.[0].faceDetection).toEqual({
      canvas: inputFrame.canvas, config: config.faceConfig
    });
  });

  it("reuses the supplied OCR worker", async () => {
    const config = options();
    await analyzeVideoFrame(frame(), "demo-video", config);
    expect(analyzeMock.mock.calls[0]?.[1].client).toBe(config.client);
  });

  it("defaults to Quick OCR", async () => {
    await analyzeVideoFrame(frame(), "demo-video", options());
    expect(analyzeMock.mock.calls[0]?.[1].profile).toBe("quick");
  });

  it.each(["quick", "smart", "deep"] as const)("supports %s OCR", async profile => {
    await analyzeVideoFrame(frame(), "demo-video", options({ profile }));
    expect(analyzeMock.mock.calls[0]?.[1].profile).toBe(profile);
  });

  it("reports reduced frame resolution", async () => {
    const result = await analyzeVideoFrame(frame({ resized: true }), "demo-video", options());
    expect(result.status).toBe("partial");
    expect(result.warnings.join(" ")).toMatch(/resolution was reduced/);
  });

  it("preserves partial AI results", async () => {
    analyzeMock.mockResolvedValueOnce({
      content_id: "demo-video", status: "partial",
      findings: [finding], warnings: ["Partial OCR."]
    });
    const result = await analyzeVideoFrame(frame(), "demo-video", options());
    expect(result.status).toBe("partial");
    expect(result.warnings).toContain("Partial OCR.");
  });

  it("preserves AI error status", async () => {
    analyzeMock.mockResolvedValueOnce({
      content_id: "demo-video", status: "error",
      findings: [], warnings: ["AI failed."]
    });
    const result = await analyzeVideoFrame(frame(), "demo-video", options());
    expect(result.status).toBe("error");
  });

  it("rejects empty content IDs", async () => {
    await expect(analyzeVideoFrame(frame(), " ", options())).rejects.toThrow(/content ID/);
    expect(analyzeMock).not.toHaveBeenCalled();
  });

  it.each([-1, 1.5, NaN, Infinity])("rejects invalid frame index %s", async frame_index => {
    await expect(analyzeVideoFrame(frame({ frame_index }), "demo-video", options())).rejects.toThrow(/frame index/);
  });

  it.each([-1, NaN, Infinity])("rejects invalid timestamp %s", async timestamp_ms => {
    await expect(analyzeVideoFrame(frame({ timestamp_ms }), "demo-video", options())).rejects.toThrow(/timestamp/);
  });

  it.each([0, -1, 1.5, NaN, Infinity])("rejects invalid width %s", async width => {
    await expect(analyzeVideoFrame(frame({ width }), "demo-video", options())).rejects.toThrow(/video frame/);
  });

  it("rejects mismatched canvas dimensions", async () => {
    await expect(analyzeVideoFrame(frame({ width: 8 }), "demo-video", options())).rejects.toThrow(/video frame/);
  });

  it("rejects unavailable canvas contexts", async () => {
    getContext.mockReturnValueOnce(null);
    await expect(analyzeVideoFrame(frame(), "demo-video", options())).rejects.toThrow(/pixels/);
  });

  it("supports cancellation before AI analysis", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(analyzeVideoFrame(frame(), "demo-video", options({ signal: controller.signal }))).rejects.toMatchObject({ name: "AbortError" });
    expect(analyzeMock).not.toHaveBeenCalled();
  });

  it("supports cancellation after AI analysis", async () => {
    const controller = new AbortController();
    analyzeMock.mockImplementationOnce(async () => {
      controller.abort();
      return { content_id: "demo-video", status: "success", findings: [], warnings: [] };
    });
    await expect(analyzeVideoFrame(frame(), "demo-video", options({ signal: controller.signal }))).rejects.toMatchObject({ name: "AbortError" });
  });

  it("leaves frame resource ownership with the caller", async () => {
    await analyzeVideoFrame(frame(), "demo-video", options());
    expect(release).not.toHaveBeenCalled();
  });

  it("does not mutate the original privacy finding", async () => {
    await analyzeVideoFrame(frame(), "demo-video", options());
    expect(finding).not.toHaveProperty("timestamp_ms");
    expect(finding).not.toHaveProperty("frame_index");
  });
});
