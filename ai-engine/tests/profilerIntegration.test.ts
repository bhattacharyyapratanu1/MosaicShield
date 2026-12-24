import {
  describe,
  it,
  expect,
  vi,
  beforeEach
} from "vitest";

import {
  AnalysisProfiler
} from "../src/analysisProfiler";

import {
  analyzeImage
} from "../src/analyzer";

import {
  extractImageText
} from "../src/ocr";

import {
  extractImageMetadata
} from "../src/metadata";

vi.mock("../src/ocr", () => ({
  extractImageText: vi.fn()
}));

vi.mock("../src/metadata", () => ({
  extractImageMetadata: vi.fn()
}));

describe("Traditional analyzer performance integration", () => {

  const input = {
    content_id: "profiler-demo",
    image: Buffer.from("synthetic-image"),
    dimensions: {
      width: 100,
      height: 100
    }
  };

  beforeEach(() => {

    vi.resetAllMocks();

    vi.mocked(extractImageText)
      .mockResolvedValue({
        text: "",
        confidence: 0.95,
        words: []
      });

    vi.mocked(extractImageMetadata)
      .mockResolvedValue({
        latitude: null,
        longitude: null,
        captured_at: null,
        camera_make: null,
        camera_model: null,
        has_gps: false,
        status: "unavailable"
      });

  });

  it("records all required image processing stages", async () => {

    const profiler = new AnalysisProfiler();

    await analyzeImage(input, profiler);

    expect(
      profiler.getReport().stages.map(
        item => item.stage
      )
    ).toEqual([
      "traditional_ocr",
      "sensitive_text_mapping",
      "surroundings_mapping",
      "metadata"
    ]);

  });

  it("records successful operation completion", async () => {

    const profiler = new AnalysisProfiler();

    await analyzeImage(input, profiler);

    expect(
      profiler.getReport().stages.every(
        item => item.status === "success"
      )
    ).toBe(true);

  });

  it("records nonnegative processing durations", async () => {

    const profiler = new AnalysisProfiler();

    await analyzeImage(input, profiler);

    expect(
      profiler.getReport().stages.every(
        item =>
          Number.isFinite(item.duration_ms) &&
          item.duration_ms >= 0
      )
    ).toBe(true);

  });

  it("records both caption processing operations", async () => {

    const profiler = new AnalysisProfiler();

    await analyzeImage({
      ...input,
      caption: "Contact student@example.com"
    }, profiler);

    expect(
      profiler.getReport().stages.filter(
        item => item.stage === "caption"
      )
    ).toHaveLength(2);

  });

  it("does not record skipped optional stages", async () => {

    const profiler = new AnalysisProfiler();

    await analyzeImage(input, profiler);

    const stages = profiler.getReport().stages.map(
      item => item.stage
    );

    expect(stages).not.toContain("caption");
    expect(stages).not.toContain("qr_detection");
    expect(stages).not.toContain("barcode_detection");
    expect(stages).not.toContain("face_detection");

  });

  it("records OCR failures without stopping metadata analysis", async () => {

    const profiler = new AnalysisProfiler();

    vi.mocked(extractImageText)
      .mockRejectedValue(
        new Error("PRIVATE_OCR_ERROR")
      );

    const result = await analyzeImage(
      input,
      profiler
    );

    const stages = profiler.getReport().stages;

    expect(result.status).toBe("partial");

    expect(stages[0]?.stage)
      .toBe("traditional_ocr");

    expect(stages[0]?.status)
      .toBe("error");

    expect(stages[1]?.stage)
      .toBe("metadata");

    expect(stages[1]?.status)
      .toBe("success");

  });

  it("records metadata extraction failures", async () => {

    const profiler = new AnalysisProfiler();

    vi.mocked(extractImageMetadata)
      .mockRejectedValue(
        new Error("PRIVATE_METADATA_ERROR")
      );

    const result = await analyzeImage(
      input,
      profiler
    );

    expect(result.status).toBe("partial");

    expect(
      profiler.getReport().stages.find(
        item => item.stage === "metadata"
      )?.status
    ).toBe("error");

  });

  it("continues caption analysis after image failures", async () => {

    const profiler = new AnalysisProfiler();

    vi.mocked(extractImageText)
      .mockRejectedValue(new Error("OCR failure"));

    vi.mocked(extractImageMetadata)
      .mockRejectedValue(new Error("Metadata failure"));

    const result = await analyzeImage({
      ...input,
      caption: "Contact student@example.com"
    }, profiler);

    expect(result.findings.some(
      item => item.category === "email"
    )).toBe(true);

    expect(
      profiler.getReport().stages.filter(
        item => item.stage === "caption"
      )
    ).toHaveLength(2);

  });

  it("does not expose private content in performance reports", async () => {

    const profiler = new AnalysisProfiler();

    await analyzeImage({
      ...input,
      caption: "Contact private@example.com"
    }, profiler);

    const report = JSON.stringify(
      profiler.getReport()
    );

    expect(report).not.toContain(
      "private@example.com"
    );

    expect(report).not.toContain(
      "synthetic-image"
    );

    expect(report).not.toContain(
      "profiler-demo"
    );

  });

  it("does not expose private error details", async () => {

    const profiler = new AnalysisProfiler();

    vi.mocked(extractImageText)
      .mockRejectedValue(
        new Error("PRIVATE_INTERNAL_ERROR")
      );

    await analyzeImage(input, profiler);

    expect(
      JSON.stringify(profiler.getReport())
    ).not.toContain("PRIVATE_INTERNAL_ERROR");

  });

  it("preserves the existing analysis response format", async () => {

    const profiler = new AnalysisProfiler();

    const result = await analyzeImage(
      input,
      profiler
    );

    expect(Object.keys(result).sort()).toEqual([
      "content_id",
      "findings",
      "status",
      "warnings"
    ]);

  });

  it("supports existing callers without an explicit profiler", async () => {

    const result = await analyzeImage(input);

    expect(result.status).toBe("success");

  });

});
