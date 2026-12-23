import {
  describe,
  it,
  expect,
  vi,
  beforeEach
} from "vitest";

import { analyzeImage } from "../src/analyzer";

import {
  detectFacesMultiScale
} from "../src/multiScaleFaceDetector";

import type {
  PrivacyFinding
} from "../src/types";

vi.mock("../src/ocr", () => ({
  extractImageText: vi.fn(async () => ({
    text: "",
    confidence: 1,
    words: []
  }))
}));

vi.mock("../src/metadata", () => ({
  extractImageMetadata: vi.fn(async () => ({
    status: "success",
    has_gps: false
  }))
}));

vi.mock("../src/multiScaleFaceDetector", () => ({
  detectFacesMultiScale: vi.fn()
}));

const mockDetect = vi.mocked(detectFacesMultiScale);

const config = {
  wasmPath: "/local-wasm",
  modelPath: "/models/face.tflite"
};

const canvas = {
  width: 1000,
  height: 800
} as HTMLCanvasElement;

const input = {
  content_id: "face-integration-test",
  image: new Blob(["synthetic test"]),
  dimensions: {
    width: 1000,
    height: 800
  },
  caption: "Contact me at demo@example.com."
};

const faceFinding: PrivacyFinding = {
  finding_id: "test-face-1",
  content_id: input.content_id,
  category: "face",
  display_value: "[Face detected]",
  confidence: 0.95,
  severity: "moderate",
  source: "computer_vision",
  bounding_box: {
    x: 0.1,
    y: 0.1,
    width: 0.2,
    height: 0.2
  },
  explanation: "A human face was detected.",
  recommended_actions: [
    "blur",
    "mask",
    "review_manually"
  ]
};

describe("MosaicVision Face Integration", () => {

  beforeEach(() => {
    mockDetect.mockReset();
    mockDetect.mockResolvedValue([faceFinding]);
  });

  it("includes face findings in unified analysis", async () => {
    const result = await analyzeImage({
      ...input,
      faceDetection: { canvas, config }
    });

    expect(result.findings).toContainEqual(faceFinding);
    expect(result.status).toBe("success");
  });

  it("preserves caption findings alongside faces", async () => {
    const result = await analyzeImage({
      ...input,
      faceDetection: { canvas, config }
    });

    expect(result.findings.map(f => f.category))
      .toEqual(expect.arrayContaining(["face", "email"]));
  });

  it("passes the correct content ID and configuration", async () => {
    await analyzeImage({
      ...input,
      faceDetection: { canvas, config }
    });

    expect(mockDetect).toHaveBeenCalledWith(
      canvas,
      input.content_id,
      config
    );
  });

  it("supports callers without face detection", async () => {
    const result = await analyzeImage(input);

    expect(mockDetect).not.toHaveBeenCalled();
    expect(result.status).toBe("success");
  });

  it("handles images containing no faces", async () => {
    mockDetect.mockResolvedValue([]);

    const result = await analyzeImage({
      ...input,
      faceDetection: { canvas, config }
    });

    expect(result.findings.filter(
      f => f.category === "face"
    )).toHaveLength(0);

    expect(result.status).toBe("success");
  });

  it("preserves other findings when face detection fails", async () => {
    mockDetect.mockRejectedValue(
      new Error("Model initialization failed")
    );

    const result = await analyzeImage({
      ...input,
      faceDetection: { canvas, config }
    });

    expect(result.status).toBe("partial");

    expect(result.findings.some(
      f => f.category === "email"
    )).toBe(true);

    expect(result.warnings).toContain(
      "Face privacy analysis could not be completed."
    );
  });

  it("rejects mismatched canvas dimensions", async () => {
    const result = await analyzeImage({
      ...input,
      faceDetection: {
        canvas: {
          width: 500,
          height: 400
        } as HTMLCanvasElement,
        config
      }
    });

    expect(mockDetect).not.toHaveBeenCalled();
    expect(result.status).toBe("partial");
    expect(result.warnings).toContain(
      "Face privacy analysis could not be completed."
    );
  });

  it("supports multiple face findings", async () => {
    mockDetect.mockResolvedValue([
      faceFinding,
      {
        ...faceFinding,
        finding_id: "test-face-2",
        bounding_box: {
          x: 0.6,
          y: 0.4,
          width: 0.2,
          height: 0.2
        }
      }
    ]);

    const result = await analyzeImage({
      ...input,
      faceDetection: { canvas, config }
    });

    expect(result.findings.filter(
      f => f.category === "face"
    )).toHaveLength(2);
  });

});
