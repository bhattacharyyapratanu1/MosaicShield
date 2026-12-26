import {
  describe,
  it,
  expect,
  vi,
  beforeEach
} from "vitest";

const mocks = vi.hoisted(() => ({
  detect: vi.fn(),
  close: vi.fn(),
  createFromOptions: vi.fn(),
  forVisionTasks: vi.fn()
}));

vi.mock("@mediapipe/tasks-vision", () => ({
  FaceDetector: {
    createFromOptions: mocks.createFromOptions
  },
  FilesetResolver: {
    forVisionTasks: mocks.forVisionTasks
  }
}));

import {
  detectFaces,
  disposeFaceDetector
} from "../src/faceDetector";

const config = {
  wasmPath: "/local-wasm",
  modelPath: "/models/face.tflite"
};

const image = {
  width: 1000,
  height: 800
} as HTMLCanvasElement;

function makeDetection(
  x = 100,
  y = 80,
  width = 200,
  height = 160,
  score = 0.95
) {
  return {
    boundingBox: {
      originX: x,
      originY: y,
      width,
      height
    },
    categories: [{ score }],
    keypoints: [
      { x: (x + width * 0.30) / 1000, y: (y + height * 0.30) / 800 },
      { x: (x + width * 0.70) / 1000, y: (y + height * 0.30) / 800 },
      { x: (x + width * 0.50) / 1000, y: (y + height * 0.50) / 800 },
      { x: (x + width * 0.50) / 1000, y: (y + height * 0.70) / 800 },
      { x: (x + width * 0.08) / 1000, y: (y + height * 0.48) / 800 },
      { x: (x + width * 0.92) / 1000, y: (y + height * 0.48) / 800 }
    ]
  };
}

describe("MosaicVision Face Detection", () => {
  beforeEach(async () => {
    await disposeFaceDetector();

    vi.resetAllMocks();

    mocks.forVisionTasks.mockResolvedValue({});

    mocks.createFromOptions.mockResolvedValue({
      detect: mocks.detect,
      close: mocks.close
    });

    mocks.detect.mockReturnValue({
      detections: [makeDetection()]
    });
  });

  it("detects a face", async () => {
    const findings = await detectFaces(
      image, "photo-1", config
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]?.category).toBe("face");
  });

  it("detects multiple faces", async () => {
    mocks.detect.mockReturnValue({
      detections: [
        makeDetection(),
        makeDetection(400, 200)
      ]
    });

    const findings = await detectFaces(
      image, "photo-2", config
    );

    expect(findings).toHaveLength(2);
    expect(findings[0]?.finding_id)
      .not.toBe(findings[1]?.finding_id);
  });

  it("returns normalized bounding boxes", async () => {
    const findings = await detectFaces(
      image, "photo-3", config
    );

    expect(findings[0]?.bounding_box).toEqual({
      x: 0.1,
      y: 0.1,
      width: 0.2,
      height: 0.2
    });
  });

  it("preserves the detection confidence", async () => {
    const findings = await detectFaces(
      image, "photo-4", config
    );

    expect(findings[0]?.confidence).toBe(0.95);
  });

  it("preserves the correct content ID", async () => {
    const findings = await detectFaces(
      image, "unique-photo", config
    );

    expect(findings[0]?.content_id)
      .toBe("unique-photo");
  });

  it("does not return facial identity information", async () => {
    const findings = await detectFaces(
      image, "photo-5", config
    );

    expect(findings[0]?.display_value)
      .toBe("[Face detected]");
  });

  it("recommends protective actions", async () => {
    const findings = await detectFaces(
      image, "photo-6", config
    );

    expect(findings[0]?.recommended_actions)
      .toEqual(["blur", "mask", "review_manually"]);
  });

  it("classifies supported facial geometry", async () => {
    const findings = await detectFaces(image, "supported", config);
    expect(findings[0]?.display_value).toBe("[Face detected]");
    expect(findings[0]?.recommended_actions).toEqual(["blur", "mask", "review_manually"]);
  });

  it("classifies low-confidence candidates as possible faces", async () => {
    mocks.detect.mockReturnValue({
      detections: [makeDetection(100, 80, 200, 160, 0.45)]
    });
    const findings = await detectFaces(image, "uncertain", config);
    expect(findings[0]?.display_value).toBe("[Possible face]");
    expect(findings[0]?.recommended_actions).toEqual(["review_manually"]);
  });

  it("supports the confidence boundary with plausible geometry", async () => {
    mocks.detect.mockReturnValue({
      detections: [makeDetection(100, 80, 200, 160, 0.60)]
    });
    const findings = await detectFaces(image, "boundary", config);
    expect(findings[0]?.display_value).toBe("[Face detected]");
  });

  it("retains candidates with missing keypoints", async () => {
    mocks.detect.mockReturnValue({
      detections: [{ ...makeDetection(), keypoints: undefined }]
    });
    const findings = await detectFaces(image, "missing", config);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.display_value).toBe("[Possible face]");
    expect(findings[0]?.recommended_actions).toEqual(["review_manually"]);
  });

  it("retains candidates with incomplete keypoints", async () => {
    const detection = makeDetection();
    mocks.detect.mockReturnValue({
      detections: [{ ...detection, keypoints: detection.keypoints.slice(0, 3) }]
    });
    const findings = await detectFaces(image, "incomplete", config);
    expect(findings[0]?.display_value).toBe("[Possible face]");
  });

  it("classifies inconsistent facial geometry", async () => {
    const detection = makeDetection();
    mocks.detect.mockReturnValue({
      detections: [{
        ...detection,
        keypoints: detection.keypoints.map(() => ({ x: 0.2, y: 0.2 }))
      }]
    });
    const findings = await detectFaces(image, "inconsistent", config);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.display_value).toBe("[Unverified face candidate]");
    expect(findings[0]?.recommended_actions).toEqual(["review_manually"]);
  });

  it("preserves the face category for uncertain candidates", async () => {
    mocks.detect.mockReturnValue({
      detections: [makeDetection(100, 80, 200, 160, 0.45)]
    });
    const findings = await detectFaces(image, "category", config);
    expect(findings[0]?.category).toBe("face");
    expect(findings[0]?.confidence).toBe(0.45);
    expect(findings[0]?.severity).toBe("moderate");
  });

  it("does not expose raw facial keypoints in findings", async () => {
    const findings = await detectFaces(image, "privacy", config);
    expect(findings[0]).not.toHaveProperty("keypoints");
    expect(findings[0]).not.toHaveProperty("identity");
    expect(findings[0]).not.toHaveProperty("landmarks");
  });

  it("returns no findings when no faces exist", async () => {
    mocks.detect.mockReturnValue({
      detections: []
    });

    const findings = await detectFaces(
      image, "photo-7", config
    );

    expect(findings).toEqual([]);
  });

  it("clamps bounding boxes to image boundaries", async () => {
    mocks.detect.mockReturnValue({
      detections: [
        makeDetection(-50, -40, 200, 160)
      ]
    });

    const findings = await detectFaces(
      image, "photo-8", config
    );

    expect(findings[0]?.bounding_box).toEqual({
      x: 0,
      y: 0,
      width: 0.15,
      height: 0.15
    });
  });

  it("rejects invalid image dimensions", async () => {
    const invalid = {
      width: 0,
      height: 800
    } as HTMLCanvasElement;

    await expect(
      detectFaces(invalid, "invalid", config)
    ).rejects.toThrow("Invalid image dimensions");
  });

  it("ignores detections without bounding boxes", async () => {
    mocks.detect.mockReturnValue({
      detections: [
        { categories: [{ score: 0.9 }] }
      ]
    });

    const findings = await detectFaces(
      image, "photo-9", config
    );

    expect(findings).toEqual([]);
  });

  it("reuses the initialized face detector", async () => {
    await detectFaces(image, "first", config);
    await detectFaces(image, "second", config);

    expect(mocks.createFromOptions)
      .toHaveBeenCalledTimes(1);
  });

  it("handles model initialization failure", async () => {
    mocks.createFromOptions.mockRejectedValueOnce(
      new Error("Model loading failed")
    );

    await expect(
      detectFaces(image, "photo-10", config)
    ).rejects.toThrow("Model loading failed");

    const findings = await detectFaces(
      image, "retry", config
    );

    expect(findings).toHaveLength(1);
  });

  it("releases model resources", async () => {
    await detectFaces(image, "photo-11", config);
    await disposeFaceDetector();

    expect(mocks.close).toHaveBeenCalledTimes(1);
  });
});
