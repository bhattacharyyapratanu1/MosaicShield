import {
  AnalysisProfiler
} from "../src/analysisProfiler";

import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";

import {
  analyzeImage
} from "../src/analyzer";

import {
  analyzeImageAdvanced
} from "../src/advancedAnalyzer";

import type {
  AdvancedImageAnalysisOptions
} from "../src/advancedAnalyzer";

import type {
  OCRWorkerClient
} from "../src/workers/ocrWorkerClient";

import type {
  OptimizedOCRResult
} from "../src/optimizedOCR";

import type {
  PrivacyFinding
} from "../src/types";

vi.mock("../src/analyzer", () => ({
  analyzeImage: vi.fn()
}));

const baseAnalyzer = vi.mocked(analyzeImage);

const scan = vi.fn();

const bitmap = {
  width: 800,
  height: 600,
  close: vi.fn()
};

const createBitmap = vi.fn();

function createFinding(
  overrides: Partial<PrivacyFinding> = {}
): PrivacyFinding {

  return {
    finding_id: crypto.randomUUID(),
    content_id: "demo-image",
    category: "email",
    display_value: "[Hidden email]",
    confidence: 0.85,
    severity: "moderate",
    source: "ocr",
    bounding_box: {
      x: 0.1,
      y: 0.2,
      width: 0.4,
      height: 0.1
    },
    explanation: "Sensitive email detected.",
    recommended_actions: [
      "mask",
      "review_manually"
    ],
    ...overrides
  };

}

function createInput():
  Parameters<typeof analyzeImage>[0] {

  return {
    content_id: "demo-image",
    image: new Blob(["synthetic-test-image"]),
    dimensions: {
      width: 800,
      height: 600
    }
  };

}

function createOptions(
  overrides: Partial<AdvancedImageAnalysisOptions> = {}
): AdvancedImageAnalysisOptions {

  return {
    client: {
      scan
    } as unknown as OCRWorkerClient,

    canvas: {
      width: 800,
      height: 600
    } as HTMLCanvasElement,

    config: {
      wasmPath: "/wasm/",
      detectionPath: "/models/detection.onnx",
      recognitionPath: "/models/recognition.onnx",
      dictionaryPath: "/models/dictionary.txt"
    },

    ...overrides
  };

}

function createNeuralResult(
  overrides: Partial<OptimizedOCRResult> = {}
): OptimizedOCRResult {

  return {
    status: "success",
    regions: [],
    attemptedAngles: [0],
    successfulAngles: [0],
    failedAngles: [],
    warnings: [],
    processingTimeMs: 100,
    profile: "smart",
    originalWidth: 800,
    originalHeight: 600,
    scanWidth: 800,
    scanHeight: 600,
    resized: false,
    rawRegionCount: 0,
    duplicatesRemoved: 0,
    privacyFindings: [],
    ...overrides
  };

}

describe("Advanced unified image analyzer", () => {

  beforeEach(() => {

    vi.resetAllMocks();

    createBitmap.mockResolvedValue(bitmap);

    vi.stubGlobal(
      "createImageBitmap",
      createBitmap
    );

    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "success",
      findings: [],
      warnings: []
    });

    scan.mockResolvedValue(
      createNeuralResult()
    );

  });

  it("completes unified image analysis", async () => {

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.status).toBe("success");
    expect(baseAnalyzer).toHaveBeenCalledOnce();
    expect(scan).toHaveBeenCalledOnce();

  });

  it("preserves traditional findings", async () => {

    const finding = createFinding();

    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "success",
      findings: [finding],
      warnings: []
    });

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.findings).toEqual([finding]);

  });

  it("includes advanced neural findings", async () => {

    scan.mockResolvedValue(
      createNeuralResult({
        privacyFindings: [
          createFinding({
            category: "institution"
          })
        ]
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.category)
      .toBe("institution");

  });

  it("assigns the actual content identifier", async () => {

    scan.mockResolvedValue(
      createNeuralResult({
        privacyFindings: [
          createFinding({
            content_id: "neural-ocr-pending"
          })
        ]
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.findings[0]?.content_id)
      .toBe("demo-image");

  });

  it("consolidates four OCR observations", async () => {
    const original = createFinding();
    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "success",
      findings: [original],
      warnings: []
    });
    scan.mockResolvedValue(createNeuralResult({
      privacyFindings: [createFinding(), createFinding(), createFinding()]
    }));
    const result = await analyzeImageAdvanced(createInput(), createOptions());
    expect(result.status).toBe("success");
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.finding_id).toBe(original.finding_id);
  });

  it("consolidates neural-only duplicate observations", async () => {
    scan.mockResolvedValue(createNeuralResult({
      privacyFindings: Array.from({ length: 6 }, () => createFinding())
    }));
    const result = await analyzeImageAdvanced(createInput(), createOptions());
    expect(result.findings).toHaveLength(1);
  });

  it("consolidates traditional-only duplicate observations", async () => {
    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "success",
      findings: [createFinding(), createFinding(), createFinding()],
      warnings: []
    });
    const result = await analyzeImageAdvanced(createInput(), createOptions());
    expect(result.findings).toHaveLength(1);
  });

  it("preserves separate sensitive regions during consolidation", async () => {
    scan.mockResolvedValue(createNeuralResult({
      privacyFindings: [
        createFinding(),
        createFinding(),
        createFinding({ bounding_box: { x: 0.6, y: 0.7, width: 0.2, height: 0.1 } })
      ]
    }));
    const result = await analyzeImageAdvanced(createInput(), createOptions());
    expect(result.findings).toHaveLength(2);
  });

  it("preserves non-OCR findings during consolidation", async () => {
    const face = createFinding({ category: "face", source: "computer_vision" });
    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "success",
      findings: [face, createFinding()],
      warnings: []
    });
    scan.mockResolvedValue(createNeuralResult({
      privacyFindings: [createFinding(), createFinding()]
    }));
    const result = await analyzeImageAdvanced(createInput(), createOptions());
    expect(result.findings).toHaveLength(2);
    expect(result.findings).toContainEqual(face);
  });

  it("preserves maximum confidence across multiple observations", async () => {
    scan.mockResolvedValue(createNeuralResult({
      privacyFindings: [
        createFinding({ confidence: 0.6 }),
        createFinding({ confidence: 0.99 }),
        createFinding({ confidence: 0.8 })
      ]
    }));
    const result = await analyzeImageAdvanced(createInput(), createOptions());
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.confidence).toBe(0.99);
  });

  it("preserves all protection actions across multiple observations", async () => {
    scan.mockResolvedValue(createNeuralResult({
      privacyFindings: [
        createFinding({ recommended_actions: ["mask"] }),
        createFinding({ recommended_actions: ["blur"] }),
        createFinding({ recommended_actions: ["review_manually"] })
      ]
    }));
    const result = await analyzeImageAdvanced(createInput(), createOptions());
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.recommended_actions).toEqual(["mask", "blur", "review_manually"]);
  });

  it("preserves unlocalized OCR findings during consolidation", async () => {
    scan.mockResolvedValue(createNeuralResult({
      privacyFindings: [
        createFinding(),
        createFinding(),
        createFinding({ bounding_box: null })
      ]
    }));
    const result = await analyzeImageAdvanced(createInput(), createOptions());
    expect(result.findings).toHaveLength(2);
    expect(result.findings.some(item => item.bounding_box === null)).toBe(true);
  });

  it("combines overlapping OCR findings", async () => {

    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "success",
      findings: [createFinding()],
      warnings: []
    });

    scan.mockResolvedValue(
      createNeuralResult({
        privacyFindings: [
          createFinding({
            confidence: 0.95
          })
        ]
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.confidence)
      .toBe(0.95);

  });

  it("preserves distinct privacy categories", async () => {

    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "success",
      findings: [createFinding()],
      warnings: []
    });

    scan.mockResolvedValue(
      createNeuralResult({
        privacyFindings: [
          createFinding({
            category: "institution"
          })
        ]
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.findings).toHaveLength(2);

  });

  it("does not expose raw recognized text", async () => {

    scan.mockResolvedValue(
      createNeuralResult({
        regions: [{
          text: "private@example.com",
          confidence: 0.99,
          bounding_box: {
            x: 0.1,
            y: 0.1,
            width: 0.4,
            height: 0.1
          },
          angleDegrees: 0
        }],
        privacyFindings: [createFinding()]
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(JSON.stringify(result))
      .not.toContain("private@example.com");

    expect(result).not.toHaveProperty("regions");

  });

  it("uses the smart profile by default", async () => {

    await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(scan).toHaveBeenCalledWith(
      bitmap,
      expect.any(Object),
      expect.objectContaining({
        profile: "smart"
      })
    );

  });

  it.each(["quick", "smart", "deep"] as const)(
    "supports the %s scan profile",
    async profile => {

      await analyzeImageAdvanced(
        createInput(),
        createOptions({ profile })
      );

      expect(scan).toHaveBeenCalledWith(
        bitmap,
        expect.any(Object),
        expect.objectContaining({ profile })
      );

    }
  );

  it("forwards progress callbacks", async () => {

    const onProgress = vi.fn();

    await analyzeImageAdvanced(
      createInput(),
      createOptions({ onProgress })
    );

    expect(scan).toHaveBeenCalledWith(
      bitmap,
      expect.any(Object),
      expect.objectContaining({ onProgress })
    );

  });

  it("forwards cancellation signals", async () => {

    const controller = new AbortController();

    await analyzeImageAdvanced(
      createInput(),
      createOptions({
        signal: controller.signal
      })
    );

    expect(scan).toHaveBeenCalledWith(
      bitmap,
      expect.any(Object),
      expect.objectContaining({
        signal: controller.signal
      })
    );

  });

  it("forwards timeout settings", async () => {

    await analyzeImageAdvanced(
      createInput(),
      createOptions({
        timeoutMs: 60000
      })
    );

    expect(scan).toHaveBeenCalledWith(
      bitmap,
      expect.any(Object),
      expect.objectContaining({
        timeoutMs: 60000
      })
    );

  });

  it("preserves findings after neural failure", async () => {

    const finding = createFinding();

    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "success",
      findings: [finding],
      warnings: []
    });

    scan.mockRejectedValue(
      new Error("Worker failed")
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.status).toBe("partial");
    expect(result.findings).toEqual([finding]);
    expect(result.warnings.length)
      .toBeGreaterThan(0);

  });

  it("handles partial neural results", async () => {

    scan.mockResolvedValue(
      createNeuralResult({
        status: "partial",
        privacyFindings: [createFinding()]
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.status).toBe("partial");
    expect(result.findings).toHaveLength(1);

  });

  it("handles unsuccessful neural scans", async () => {

    scan.mockResolvedValue(
      createNeuralResult({
        status: "error"
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.status).toBe("partial");

  });

  it("reports missing neural privacy findings", async () => {

    scan.mockResolvedValue(
      createNeuralResult({
        privacyFindings: undefined
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.status).toBe("partial");

    expect(result.warnings).toContain(
      "Advanced OCR privacy findings were unavailable."
    );

  });

  it("preserves warnings from both engines", async () => {

    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "partial",
      findings: [],
      warnings: ["Traditional OCR warning"]
    });

    scan.mockResolvedValue(
      createNeuralResult({
        warnings: ["Neural OCR warning"]
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.warnings).toContain(
      "Traditional OCR warning"
    );

    expect(result.warnings).toContain(
      "Neural OCR warning"
    );

  });

  it("removes duplicate warning messages", async () => {

    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "partial",
      findings: [],
      warnings: ["Shared warning"]
    });

    scan.mockResolvedValue(
      createNeuralResult({
        warnings: ["Shared warning"]
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.warnings).toEqual([
      "Shared warning"
    ]);

  });

  it("rejects cancellation before analysis", async () => {

    const controller = new AbortController();

    controller.abort();

    await expect(
      analyzeImageAdvanced(
        createInput(),
        createOptions({
          signal: controller.signal
        })
      )
    ).rejects.toMatchObject({
      name: "AbortError"
    });

    expect(baseAnalyzer).not.toHaveBeenCalled();
    expect(scan).not.toHaveBeenCalled();

  });

  it("rejects cancellation after traditional analysis", async () => {

    const controller = new AbortController();

    baseAnalyzer.mockImplementationOnce(async () => {

      controller.abort();

      return {
        content_id: "demo-image",
        status: "success",
        findings: [],
        warnings: []
      };

    });

    await expect(
      analyzeImageAdvanced(
        createInput(),
        createOptions({
          signal: controller.signal
        })
      )
    ).rejects.toMatchObject({
      name: "AbortError"
    });

    expect(scan).not.toHaveBeenCalled();

  });

  it("propagates worker cancellation", async () => {

    scan.mockRejectedValue(
      new DOMException(
        "OCR cancelled",
        "AbortError"
      )
    );

    await expect(
      analyzeImageAdvanced(
        createInput(),
        createOptions()
      )
    ).rejects.toMatchObject({
      name: "AbortError"
    });

  });

  it("handles cancelled neural results", async () => {

    scan.mockResolvedValue(
      createNeuralResult({
        status: "cancelled"
      })
    );

    await expect(
      analyzeImageAdvanced(
        createInput(),
        createOptions()
      )
    ).rejects.toMatchObject({
      name: "AbortError"
    });

  });

  it("handles mismatched image dimensions", async () => {

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions({
        canvas: {
          width: 400,
          height: 300
        } as HTMLCanvasElement
      })
    );

    expect(result.status).toBe("partial");
    expect(scan).not.toHaveBeenCalled();

  });

  it("handles bitmap creation failure", async () => {

    createBitmap.mockRejectedValue(
      new Error("Bitmap unavailable")
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.status).toBe("partial");
    expect(scan).not.toHaveBeenCalled();

  });

  it("recovers partial results when traditional analysis fails", async () => {

    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "error",
      findings: [],
      warnings: ["Traditional analysis failed"]
    });

    scan.mockResolvedValue(
      createNeuralResult({
        privacyFindings: [createFinding()]
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.status).toBe("partial");
    expect(result.findings).toHaveLength(1);

  });

  it("reports error when both engines fail", async () => {

    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "error",
      findings: [],
      warnings: []
    });

    scan.mockRejectedValue(
      new Error("Neural analysis failed")
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions()
    );

    expect(result.status).toBe("error");

  });

});

describe("Advanced analyzer performance integration", () => {

  beforeEach(() => {

    vi.resetAllMocks();

    createBitmap.mockResolvedValue(bitmap);

    vi.stubGlobal(
      "createImageBitmap",
      createBitmap
    );

    baseAnalyzer.mockResolvedValue({
      content_id: "demo-image",
      status: "success",
      findings: [],
      warnings: []
    });

    scan.mockResolvedValue(
      createNeuralResult()
    );

  });

  it("passes the same profiler to the traditional analyzer", async () => {

    const profiler = new AnalysisProfiler();

    const input = createInput();

    await analyzeImageAdvanced(
      input,
      createOptions({ profiler })
    );

    expect(baseAnalyzer)
      .toHaveBeenCalledWith(

        {

          ...input,

          traditionalOCR: {

            canvas: expect.anything(),

            profile: "smart"

          }

        },

        profiler

      );

    const forwardedInput =
      vi.mocked(baseAnalyzer).mock.calls[0]?.[0];

    expect(forwardedInput?.traditionalOCR?.canvas)
      .toMatchObject({

        width: 800,

        height: 600

      });

  });

  it("records neural OCR processing", async () => {

    const profiler = new AnalysisProfiler();

    await analyzeImageAdvanced(
      createInput(),
      createOptions({ profiler })
    );

    expect(
      profiler.getReport().stages.find(
        item => item.stage === "neural_ocr"
      )?.status
    ).toBe("success");

  });

  it("records finding consolidation", async () => {

    const profiler = new AnalysisProfiler();

    await analyzeImageAdvanced(
      createInput(),
      createOptions({ profiler })
    );

    expect(
      profiler.getReport().stages.find(
        item => item.stage === "finding_consolidation"
      )?.status
    ).toBe("success");

  });

  it("records neural OCR before finding consolidation", async () => {

    const profiler = new AnalysisProfiler();

    await analyzeImageAdvanced(
      createInput(),
      createOptions({ profiler })
    );

    expect(
      profiler.getReport().stages.map(
        item => item.stage
      )
    ).toEqual([
      "neural_ocr",
      "finding_consolidation"
    ]);

  });

  it("combines traditional and advanced timings", async () => {

    const profiler = new AnalysisProfiler();

    baseAnalyzer.mockImplementation(
      async (input, sharedProfiler) => {

        sharedProfiler?.measure(
          "traditional_ocr",
          () => true
        );

        return {
          content_id: input.content_id,
          status: "success",
          findings: [],
          warnings: []
        };

      }
    );

    await analyzeImageAdvanced(
      createInput(),
      createOptions({ profiler })
    );

    expect(
      profiler.getReport().stages.map(
        item => item.stage
      )
    ).toEqual([
      "traditional_ocr",
      "neural_ocr",
      "finding_consolidation"
    ]);

  });

  it("records neural OCR failures", async () => {

    const profiler = new AnalysisProfiler();

    scan.mockRejectedValue(
      new Error("PRIVATE_NEURAL_ERROR")
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions({ profiler })
    );

    expect(result.status).toBe("partial");

    expect(
      profiler.getReport().stages.find(
        item => item.stage === "neural_ocr"
      )?.status
    ).toBe("error");

  });

  it("continues consolidation after neural OCR failure", async () => {

    const profiler = new AnalysisProfiler();

    scan.mockRejectedValue(
      new Error("Synthetic neural failure")
    );

    await analyzeImageAdvanced(
      createInput(),
      createOptions({ profiler })
    );

    expect(
      profiler.getReport().stages.find(
        item => item.stage === "finding_consolidation"
      )?.status
    ).toBe("success");

  });

  it("does not retain private neural error messages", async () => {

    const profiler = new AnalysisProfiler();

    scan.mockRejectedValue(
      new Error("PRIVATE_NEURAL_ERROR")
    );

    await analyzeImageAdvanced(
      createInput(),
      createOptions({ profiler })
    );

    expect(
      JSON.stringify(profiler.getReport())
    ).not.toContain("PRIVATE_NEURAL_ERROR");

  });

  it("does not profile an analysis cancelled before starting", async () => {

    const profiler = new AnalysisProfiler();

    const controller = new AbortController();

    controller.abort();

    await expect(
      analyzeImageAdvanced(
        createInput(),
        createOptions({
          profiler,
          signal: controller.signal
        })
      )
    ).rejects.toMatchObject({
      name: "AbortError"
    });

    expect(
      profiler.getReport().stages
    ).toHaveLength(0);

    expect(baseAnalyzer)
      .not.toHaveBeenCalled();

  });

  it("records an aborted neural operation without consolidation", async () => {

    const profiler = new AnalysisProfiler();

    scan.mockRejectedValue(
      new DOMException(
        "Synthetic cancellation",
        "AbortError"
      )
    );

    await expect(
      analyzeImageAdvanced(
        createInput(),
        createOptions({ profiler })
      )
    ).rejects.toMatchObject({
      name: "AbortError"
    });

    expect(
      profiler.getReport().stages.map(
        item => ({
          stage: item.stage,
          status: item.status
        })
      )
    ).toEqual([
      {
        stage: "neural_ocr",
        status: "error"
      }
    ]);

  });

  it("distinguishes returned analysis errors from thrown errors", async () => {

    const profiler = new AnalysisProfiler();

    scan.mockResolvedValue(
      createNeuralResult({
        status: "error"
      })
    );

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions({ profiler })
    );

    expect(result.status).toBe("partial");

    expect(
      profiler.getReport().stages.find(
        item => item.stage === "neural_ocr"
      )?.status
    ).toBe("success");

  });

  it("keeps performance reports separate from privacy results", async () => {

    const profiler = new AnalysisProfiler();

    const result = await analyzeImageAdvanced(
      createInput(),
      createOptions({ profiler })
    );

    expect(Object.keys(result).sort()).toEqual([
      "content_id",
      "findings",
      "status",
      "warnings"
    ]);

  });

});
