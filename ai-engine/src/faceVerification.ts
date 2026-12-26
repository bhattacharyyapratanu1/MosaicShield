import type { BoundingBox } from "./types";

export interface FaceKeypoint {
  x: number;
  y: number;
  score?: number;
}

export interface FaceVerificationResult {
  status: "supported" | "uncertain" | "inconsistent";
  reasons: string[];
}

export function verifyFaceCandidate(
  box: BoundingBox,
  keypoints: readonly FaceKeypoint[] | undefined,
  confidence: number,
  imageWidth: number,
  imageHeight: number
): FaceVerificationResult {

  const reasons: string[] = [];

  if (![box.x, box.y, box.width, box.height, imageWidth, imageHeight, confidence].every(Number.isFinite) ||
      box.width <= 0 || box.height <= 0 ||
      imageWidth <= 0 || imageHeight <= 0 ||
      confidence < 0 || confidence > 1) {
    return { status: "inconsistent", reasons: ["Invalid candidate geometry."] };
  }

  if (!keypoints || keypoints.length < 6) {
    return { status: "uncertain", reasons: ["Insufficient facial keypoints."] };
  }

  const points = keypoints.slice(0, 6);

  if (!points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y))) {
    return { status: "inconsistent", reasons: ["Invalid facial keypoint coordinates."] };
  }

  const pixelWidth = box.width * imageWidth;
  const pixelHeight = box.height * imageHeight;
  const diagonal = Math.hypot(pixelWidth, pixelHeight);

  const rightEye = points[0]!;
  const leftEye = points[1]!;
  const nose = points[2]!;
  const mouth = points[3]!;

  function distance(a: FaceKeypoint, b: FaceKeypoint): number {
    return Math.hypot(
      (a.x - b.x) * imageWidth,
      (a.y - b.y) * imageHeight
    );
  }

  const eyeDistance = distance(rightEye, leftEye) / diagonal;
  const noseMouthDistance = distance(nose, mouth) / diagonal;

  if (eyeDistance < 0.04 || eyeDistance > 0.85) {
    reasons.push("Unusual eye separation.");
  }

  if (noseMouthDistance < 0.015 || noseMouthDistance > 0.65) {
    reasons.push("Unusual nose-to-mouth separation.");
  }

  const paddingX = box.width * 0.35;
  const paddingY = box.height * 0.35;

  const insideCount = points.filter(point =>
    point.x >= box.x - paddingX &&
    point.x <= box.x + box.width + paddingX &&
    point.y >= box.y - paddingY &&
    point.y <= box.y + box.height + paddingY
  ).length;

  if (insideCount < 4) {
    reasons.push("Facial keypoints disagree with candidate region.");
  }

  if (reasons.length >= 2) {
    return { status: "inconsistent", reasons };
  }

  if (confidence < 0.60) {
    reasons.push("Low model confidence.");
  }

  return {
    status: reasons.length === 0 ? "supported" : "uncertain",
    reasons
  };
}
