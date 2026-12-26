import { describe, expect, it } from "vitest";
import { verifyFaceCandidate } from "../src/faceVerification";
import type { FaceKeypoint } from "../src/faceVerification";

const box = { x: 0.2, y: 0.2, width: 0.4, height: 0.4 };

const points: FaceKeypoint[] = [
  { x: 0.32, y: 0.32 },
  { x: 0.48, y: 0.32 },
  { x: 0.40, y: 0.40 },
  { x: 0.40, y: 0.48 },
  { x: 0.23, y: 0.39 },
  { x: 0.57, y: 0.39 }
];

describe("Facial candidate verification", () => {

  it("supports plausible facial geometry", () => {
    expect(verifyFaceCandidate(box, points, 0.95, 1000, 1000).status).toBe("supported");
  });

  it("preserves low-confidence plausible candidates as uncertain", () => {
    expect(verifyFaceCandidate(box, points, 0.45, 1000, 1000).status).toBe("uncertain");
  });

  it("supports the confidence boundary", () => {
    expect(verifyFaceCandidate(box, points, 0.60, 1000, 1000).status).toBe("supported");
  });

  it("handles missing keypoints", () => {
    expect(verifyFaceCandidate(box, undefined, 0.95, 1000, 1000).status).toBe("uncertain");
  });

  it("handles empty keypoints", () => {
    expect(verifyFaceCandidate(box, [], 0.95, 1000, 1000).status).toBe("uncertain");
  });

  it("handles incomplete facial keypoints", () => {
    expect(verifyFaceCandidate(box, points.slice(0, 3), 0.95, 1000, 1000).status).toBe("uncertain");
  });

  it("rejects zero-width geometry", () => {
    expect(verifyFaceCandidate({ ...box, width: 0 }, points, 0.95, 1000, 1000).status).toBe("inconsistent");
  });

  it("rejects negative-height geometry", () => {
    expect(verifyFaceCandidate({ ...box, height: -1 }, points, 0.95, 1000, 1000).status).toBe("inconsistent");
  });

  it("rejects invalid image dimensions", () => {
    expect(verifyFaceCandidate(box, points, 0.95, 0, 1000).status).toBe("inconsistent");
  });

  it("rejects nonfinite confidence", () => {
    expect(verifyFaceCandidate(box, points, NaN, 1000, 1000).status).toBe("inconsistent");
  });

  it("rejects confidence outside its valid range", () => {
    expect(verifyFaceCandidate(box, points, 1.5, 1000, 1000).status).toBe("inconsistent");
  });

  it("rejects nonfinite keypoint coordinates", () => {
    const invalid = points.map(point => ({ ...point, x: Infinity }));
    expect(verifyFaceCandidate(box, invalid, 0.95, 1000, 1000).status).toBe("inconsistent");
  });

  it("identifies collapsed facial geometry", () => {
    const collapsed = points.map(() => ({ x: 0.4, y: 0.4 }));
    expect(verifyFaceCandidate(box, collapsed, 0.95, 1000, 1000).status).toBe("inconsistent");
  });

  it("preserves a candidate with one unusual geometric measurement", () => {
    const unusual = points.map((point, index) => index === 1 ? { ...points[0]! } : point);
    expect(verifyFaceCandidate(box, unusual, 0.95, 1000, 1000).status).toBe("uncertain");
  });

  it("supports rotated facial geometry", () => {
    const rotated = points.map(point => ({ x: 0.8 - point.y, y: point.x }));
    expect(verifyFaceCandidate(box, rotated, 0.95, 1000, 1000).status).toBe("supported");
  });

  it("supports landscape image coordinates", () => {
    expect(verifyFaceCandidate(box, points, 0.95, 1280, 720).status).toBe("supported");
  });

  it("supports portrait image coordinates", () => {
    expect(verifyFaceCandidate(box, points, 0.95, 720, 1280).status).toBe("supported");
  });

  it("does not mutate facial keypoints", () => {
    const before = JSON.stringify(points);
    verifyFaceCandidate(box, points, 0.95, 1000, 1000);
    expect(JSON.stringify(points)).toBe(before);
  });

});
