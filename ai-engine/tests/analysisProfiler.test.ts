import {
  describe,
  it,
  expect
} from "vitest";

import {
  AnalysisProfiler
} from "../src/analysisProfiler";

function createTestProfiler() {

  let time = 0;

  const profiler = new AnalysisProfiler(
    () => time
  );

  return {

    profiler,

    advance(milliseconds: number) {
      time += milliseconds;
    }

  };

}

describe("MosaicVision Analysis Profiler", () => {

  it("starts with an empty report", () => {

    const { profiler } = createTestProfiler();

    expect(profiler.getReport()).toEqual({
      total_duration_ms: 0,
      stages: []
    });

  });

  it("measures synchronous processing time", () => {

    const { profiler, advance } =
      createTestProfiler();

    profiler.measure("qr_detection", () => {
      advance(120);
    });

    expect(profiler.getReport().stages[0])
      .toEqual({
        stage: "qr_detection",
        duration_ms: 120,
        status: "success"
      });

  });

  it("preserves synchronous return values", () => {

    const { profiler } = createTestProfiler();

    const result = profiler.measure(
      "caption",
      () => 42
    );

    expect(result).toBe(42);

  });

  it("measures asynchronous processing time", async () => {

    const { profiler, advance } =
      createTestProfiler();

    await profiler.measureAsync(
      "traditional_ocr",
      async () => {
        advance(500);
      }
    );

    expect(profiler.getReport().stages[0])
      .toEqual({
        stage: "traditional_ocr",
        duration_ms: 500,
        status: "success"
      });

  });

  it("preserves asynchronous return values", async () => {

    const { profiler } = createTestProfiler();

    const result = await profiler.measureAsync(
      "metadata",
      async () => "completed"
    );

    expect(result).toBe("completed");

  });

  it("records synchronous failures", () => {

    const { profiler, advance } =
      createTestProfiler();

    expect(() => {

      profiler.measure("barcode_detection", () => {

        advance(80);

        throw new Error("Test failure");

      });

    }).toThrow("Test failure");

    expect(profiler.getReport().stages[0])
      .toEqual({
        stage: "barcode_detection",
        duration_ms: 80,
        status: "error"
      });

  });

  it("records asynchronous failures", async () => {

    const { profiler, advance } =
      createTestProfiler();

    await expect(

      profiler.measureAsync(
        "neural_ocr",
        async () => {

          advance(250);

          throw new Error("Test failure");

        }
      )

    ).rejects.toThrow("Test failure");

    expect(profiler.getReport().stages[0])
      .toEqual({
        stage: "neural_ocr",
        duration_ms: 250,
        status: "error"
      });

  });

  it("preserves the original error object", () => {

    const { profiler } = createTestProfiler();

    const originalError = new Error(
      "Original error"
    );

    let receivedError: unknown;

    try {

      profiler.measure("caption", () => {
        throw originalError;
      });

    } catch (error) {

      receivedError = error;

    }

    expect(receivedError).toBe(originalError);

  });

  it("records multiple processing stages", () => {

    const { profiler, advance } =
      createTestProfiler();

    profiler.measure("caption", () => {
      advance(10);
    });

    profiler.measure("qr_detection", () => {
      advance(20);
    });

    profiler.measure("barcode_detection", () => {
      advance(30);
    });

    const report = profiler.getReport();

    expect(report.stages).toHaveLength(3);

    expect(report.total_duration_ms).toBe(60);

  });

  it("includes time between processing stages", () => {

    const { profiler, advance } =
      createTestProfiler();

    profiler.measure("caption", () => {
      advance(10);
    });

    advance(40);

    profiler.measure("qr_detection", () => {
      advance(20);
    });

    expect(
      profiler.getReport().total_duration_ms
    ).toBe(70);

  });

  it("prevents negative stage durations", () => {

    const { profiler, advance } =
      createTestProfiler();

    profiler.measure("metadata", () => {
      advance(-50);
    });

    expect(
      profiler.getReport().stages[0]?.duration_ms
    ).toBe(0);

  });

  it("prevents negative total durations", () => {

    const { profiler, advance } =
      createTestProfiler();

    advance(-100);

    expect(
      profiler.getReport().total_duration_ms
    ).toBe(0);

  });

  it("returns independent report objects", () => {

    const { profiler, advance } =
      createTestProfiler();

    profiler.measure("caption", () => {
      advance(10);
    });

    const report = profiler.getReport();

    report.stages.length = 0;

    expect(
      profiler.getReport().stages
    ).toHaveLength(1);

  });

  it("protects internal stage timing records", () => {

    const { profiler, advance } =
      createTestProfiler();

    profiler.measure("caption", () => {
      advance(25);
    });

    const report = profiler.getReport();

    report.stages[0]!.duration_ms = 999;

    expect(
      profiler.getReport().stages[0]?.duration_ms
    ).toBe(25);

  });

  it("does not retain private operation results", () => {

    const { profiler } = createTestProfiler();

    profiler.measure("caption", () => {
      return "SYNTHETIC_PRIVATE_VALUE";
    });

    expect(
      JSON.stringify(profiler.getReport())
    ).not.toContain("SYNTHETIC_PRIVATE_VALUE");

  });

  it("does not retain private error messages", () => {

    const { profiler } = createTestProfiler();

    expect(() => {

      profiler.measure("caption", () => {

        throw new Error(
          "SYNTHETIC_PRIVATE_ERROR"
        );

      });

    }).toThrow();

    expect(
      JSON.stringify(profiler.getReport())
    ).not.toContain("SYNTHETIC_PRIVATE_ERROR");

  });

  it("supports repeated measurements of one stage", () => {

    const { profiler, advance } =
      createTestProfiler();

    profiler.measure("qr_detection", () => {
      advance(20);
    });

    profiler.measure("qr_detection", () => {
      advance(30);
    });

    const report = profiler.getReport();

    expect(report.stages).toHaveLength(2);

    expect(report.total_duration_ms).toBe(50);

  });

  it("supports overlapping asynchronous measurements", async () => {

    const { profiler, advance } =
      createTestProfiler();

    let finish!: () => void;

    const first = profiler.measureAsync(
      "traditional_ocr",
      () => new Promise<void>(resolve => {
        finish = resolve;
      })
    );

    advance(10);

    await profiler.measureAsync(
      "neural_ocr",
      async () => {
        advance(20);
      }
    );

    advance(10);

    finish();

    await first;

    const report = profiler.getReport();

    expect(report.total_duration_ms).toBe(40);

    expect(report.stages).toEqual([
      {
        stage: "neural_ocr",
        duration_ms: 20,
        status: "success"
      },
      {
        stage: "traditional_ocr",
        duration_ms: 40,
        status: "success"
      }
    ]);

  });

  it("continues recording after a failed stage", () => {

    const { profiler, advance } =
      createTestProfiler();

    expect(() => {

      profiler.measure("caption", () => {
        advance(10);
        throw new Error("Test failure");
      });

    }).toThrow();

    profiler.measure("qr_detection", () => {
      advance(20);
    });

    const report = profiler.getReport();

    expect(report.stages).toHaveLength(2);

    expect(report.stages[0]?.status)
      .toBe("error");

    expect(report.stages[1]?.status)
      .toBe("success");

  });

  it("supports the default performance clock", () => {

    const profiler = new AnalysisProfiler();

    profiler.measure("caption", () => true);

    expect(
      profiler.getReport().total_duration_ms
    ).toBeGreaterThanOrEqual(0);

  });

});
