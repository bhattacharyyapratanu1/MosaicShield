import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  createWorker
} from "tesseract.js";

import {
  extractImageText
} from "../src/ocr";

import {
  AnalysisProfiler
} from "../src/analysisProfiler";

vi.mock("tesseract.js", () => ({
  createWorker: vi.fn()
}));

const recognize = vi.fn();

const terminate = vi.fn();

const image = Buffer.from(
  "synthetic-test-image"
);

const dimensions = {
  width: 100,
  height: 100
};

function createOCRResponse() {

  return {
    data: {
      text: "  DEMO TEXT  ",
      confidence: 90,
      blocks: [
        {
          paragraphs: [
            {
              lines: [
                {
                  words: [
                    {
                      text: "DEMO",
                      confidence: 95,
                      bbox: {
                        x0: 10,
                        y0: 20,
                        x1: 50,
                        y1: 40
                      }
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    }
  };

}

describe("Traditional OCR lifecycle profiling", () => {

  beforeEach(() => {

    vi.resetAllMocks();

    recognize.mockResolvedValue(
      createOCRResponse()
    );

    terminate.mockResolvedValue(
      undefined
    );

    vi.mocked(createWorker)
      .mockResolvedValue({
        recognize,
        terminate
      } as unknown as Awaited<
        ReturnType<typeof createWorker>
      >);

  });

  it("records all four internal OCR stages", async () => {

    const profiler = new AnalysisProfiler();

    await extractImageText(
      image,
      dimensions,
      profiler
    );

    expect(
      profiler.getReport().stages.map(
        item => item.stage
      )
    ).toEqual([
      "ocr_worker_initialization",
      "ocr_recognition",
      "ocr_result_normalization",
      "ocr_worker_cleanup"
    ]);

  });

  it("records successful lifecycle operations", async () => {

    const profiler = new AnalysisProfiler();

    await extractImageText(
      image,
      dimensions,
      profiler
    );

    expect(
      profiler.getReport().stages.every(
        item => item.status === "success"
      )
    ).toBe(true);

  });

  it("records finite nonnegative durations", async () => {

    const profiler = new AnalysisProfiler();

    await extractImageText(
      image,
      dimensions,
      profiler
    );

    expect(
      profiler.getReport().stages.every(
        item =>
          Number.isFinite(item.duration_ms) &&
          item.duration_ms >= 0
      )
    ).toBe(true);

  });

  it("preserves OCR text and confidence normalization", async () => {

    const result = await extractImageText(
      image,
      dimensions,
      new AnalysisProfiler()
    );

    expect(result.text).toBe("DEMO TEXT");

    expect(result.confidence).toBe(0.9);

    expect(result.words[0]?.confidence)
      .toBe(0.95);

  });

  it("preserves normalized word bounding boxes", async () => {

    const result = await extractImageText(
      image,
      dimensions,
      new AnalysisProfiler()
    );

    const box = result.words[0]?.bounding_box;

    expect(box?.x).toBeCloseTo(0.1);
    expect(box?.y).toBeCloseTo(0.2);
    expect(box?.width).toBeCloseTo(0.4);
    expect(box?.height).toBeCloseTo(0.2);

  });

  it("preserves existing recognition settings", async () => {

    await extractImageText(
      image,
      dimensions,
      new AnalysisProfiler()
    );

    expect(createWorker)
      .toHaveBeenCalledWith("eng");

    expect(recognize)
      .toHaveBeenCalledWith(
        image,
        { rotateAuto: false },
        {
          text: true,
          blocks: true
        }
      );

  });

  it("terminates the worker after successful recognition", async () => {

    await extractImageText(
      image,
      dimensions,
      new AnalysisProfiler()
    );

    expect(terminate)
      .toHaveBeenCalledOnce();

  });

  it("records initialization failures", async () => {

    const profiler = new AnalysisProfiler();

    vi.mocked(createWorker)
      .mockRejectedValue(
        new Error("Initialization failed")
      );

    await expect(
      extractImageText(
        image,
        dimensions,
        profiler
      )
    ).rejects.toThrow(
      "Initialization failed"
    );

    expect(
      profiler.getReport().stages.map(
        item => ({
          stage: item.stage,
          status: item.status
        })
      )
    ).toEqual([
      {
        stage: "ocr_worker_initialization",
        status: "error"
      }
    ]);

    expect(recognize)
      .not.toHaveBeenCalled();

    expect(terminate)
      .not.toHaveBeenCalled();

  });

  it("records recognition failure and still cleans up", async () => {

    const profiler = new AnalysisProfiler();

    recognize.mockRejectedValue(
      new Error("Recognition failed")
    );

    await expect(
      extractImageText(
        image,
        dimensions,
        profiler
      )
    ).rejects.toThrow(
      "Recognition failed"
    );

    expect(
      profiler.getReport().stages.map(
        item => ({
          stage: item.stage,
          status: item.status
        })
      )
    ).toEqual([
      {
        stage: "ocr_worker_initialization",
        status: "success"
      },
      {
        stage: "ocr_recognition",
        status: "error"
      },
      {
        stage: "ocr_worker_cleanup",
        status: "success"
      }
    ]);

    expect(terminate)
      .toHaveBeenCalledOnce();

  });

  it("records normalization failures and still cleans up", async () => {

    const profiler = new AnalysisProfiler();

    recognize.mockResolvedValue({
      data: {
        text: null,
        confidence: 90,
        blocks: []
      }
    });

    await expect(
      extractImageText(
        image,
        dimensions,
        profiler
      )
    ).rejects.toThrow();

    expect(
      profiler.getReport().stages.find(
        item =>
          item.stage === "ocr_result_normalization"
      )?.status
    ).toBe("error");

    expect(terminate)
      .toHaveBeenCalledOnce();

  });

  it("records worker cleanup failures", async () => {

    const profiler = new AnalysisProfiler();

    terminate.mockRejectedValue(
      new Error("Cleanup failed")
    );

    await expect(
      extractImageText(
        image,
        dimensions,
        profiler
      )
    ).rejects.toThrow(
      "Cleanup failed"
    );

    expect(
      profiler.getReport().stages.find(
        item => item.stage === "ocr_worker_cleanup"
      )?.status
    ).toBe("error");

  });

  it("supports existing callers without profiling", async () => {

    const result = await extractImageText(
      image,
      dimensions
    );

    expect(result.text)
      .toBe("DEMO TEXT");

    expect(terminate)
      .toHaveBeenCalledOnce();

  });

  it("supports OCR without image dimensions", async () => {

    const result = await extractImageText(
      image,
      undefined,
      new AnalysisProfiler()
    );

    expect(result.text)
      .toBe("DEMO TEXT");

    expect(result.words)
      .toEqual([]);

  });

  it("does not retain recognized text in performance reports", async () => {

    const profiler = new AnalysisProfiler();

    await extractImageText(
      image,
      dimensions,
      profiler
    );

    const report = JSON.stringify(
      profiler.getReport()
    );

    expect(report)
      .not.toContain("DEMO TEXT");

    expect(report)
      .not.toContain("synthetic-test-image");

  });

  it("does not retain private error details", async () => {

    const profiler = new AnalysisProfiler();

    recognize.mockRejectedValue(
      new Error("PRIVATE_OCR_FAILURE")
    );

    await expect(
      extractImageText(
        image,
        dimensions,
        profiler
      )
    ).rejects.toThrow();

    expect(
      JSON.stringify(profiler.getReport())
    ).not.toContain(
      "PRIVATE_OCR_FAILURE"
    );

  });

  it("records internal stages inside the parent OCR measurement", async () => {

    const profiler = new AnalysisProfiler();

    await profiler.measureAsync(
      "traditional_ocr",
      () => extractImageText(
        image,
        dimensions,
        profiler
      )
    );

    expect(
      profiler.getReport().stages.map(
        item => item.stage
      )
    ).toEqual([
      "ocr_worker_initialization",
      "ocr_recognition",
      "ocr_result_normalization",
      "ocr_worker_cleanup",
      "traditional_ocr"
    ]);

  });

});
