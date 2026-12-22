import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach
} from "vitest";

import {
  detectFacesMultiScale
} from "../src/multiScaleFaceDetector";

import { detectFaces } from "../src/faceDetector";

import type { PrivacyFinding } from "../src/types";

vi.mock("../src/faceDetector", () => ({
  detectFaces: vi.fn()
}));

const mockDetect = vi.mocked(detectFaces);

const config = {
  wasmPath: "/local-wasm",
  modelPath: "/models/face.tflite"
};

const image = {
  width: 1000,
  height: 800
} as HTMLCanvasElement;

const drawImage = vi.fn();
const clearRect = vi.fn();

const tile = {
  width: 0,
  height: 0,
  getContext: vi.fn(() => ({
    drawImage,
    clearRect
  }))
};

const face: PrivacyFinding = {
  finding_id: "tile-face",
  content_id: "test-image",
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

describe("Multi-scale face scanning pipeline", () => {

  beforeEach(() => {
    mockDetect.mockReset();
    mockDetect.mockResolvedValue([]);

    drawImage.mockClear();
    clearRect.mockClear();

    vi.stubGlobal("document", {
      createElement: vi.fn(() => tile)
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("scans the original image first", async () => {
    await detectFacesMultiScale(
      image, "test-image", config
    );

    expect(mockDetect).toHaveBeenNthCalledWith(
      1, image, "test-image", config
    );
  });

  it("performs full image and overlapping tile scans", async () => {
    await detectFacesMultiScale(
      image, "test-image", config
    );

    expect(mockDetect).toHaveBeenCalledTimes(21);
    expect(drawImage).toHaveBeenCalledTimes(20);
  });

  it("returns no findings for an empty scene", async () => {
    const result = await detectFacesMultiScale(
      image, "test-image", config
    );

    expect(result).toEqual([]);
  });

  it("maps tile coordinates to the original image", async () => {
    mockDetect
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([face]);

    const result = await detectFacesMultiScale(
      image, "test-image", config
    );

    expect(result).toHaveLength(1);

    const box = result[0]?.bounding_box;

    expect(box?.x).toBeCloseTo(0.065);
    expect(box?.y).toBeCloseTo(0.065);
    expect(box?.width).toBeCloseTo(0.13);
    expect(box?.height).toBeCloseTo(0.13);
  });

  it("maps an offset tile correctly", async () => {
    mockDetect
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([face]);

    const result = await detectFacesMultiScale(
      image, "test-image", config
    );

    const box = result[0]?.bounding_box;

    expect(box?.x).toBeCloseTo(0.415);
    expect(box?.y).toBeCloseTo(0.065);
  });

  it("preserves original image dimensions", async () => {
    await detectFacesMultiScale(
      image, "test-image", config
    );

    expect(image.width).toBe(1000);
    expect(image.height).toBe(800);
  });

  it("rejects invalid image dimensions", async () => {
    await expect(
      detectFacesMultiScale(
        { width: 0, height: 800 } as HTMLCanvasElement,
        "test-image",
        config
      )
    ).rejects.toThrow();
  });

  it("propagates detector failures to the analyzer", async () => {
    mockDetect.mockRejectedValue(
      new Error("Detector failed")
    );

    await expect(
      detectFacesMultiScale(
        image, "test-image", config
      )
    ).rejects.toThrow("Detector failed");
  });

});
