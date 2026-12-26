import {
  FaceDetector,
  FilesetResolver
} from "@mediapipe/tasks-vision";

import type {
  PrivacyFinding,
  BoundingBox
} from "./types";

import { verifyFaceCandidate } from "./faceVerification";

export interface FaceDetectorConfig {
  wasmPath: string;
  modelPath: string;
  diagnostics?: boolean;
}

let detectorPromise: Promise<FaceDetector> | null = null;

export async function initializeFaceDetector(
  config: FaceDetectorConfig
): Promise<FaceDetector> {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        config.wasmPath
      );

      return FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: config.modelPath,
          delegate: "CPU"
        },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.4,
        minSuppressionThreshold: 0.3
      });
    })().catch((error) => {
      detectorPromise = null;
      throw error;
    });
  }

  return detectorPromise;
}

export async function detectFaces(
  image: HTMLCanvasElement,
  contentId: string,
  config: FaceDetectorConfig
): Promise<PrivacyFinding[]> {
  const width = image.width;
  const height = image.height;

  if (width <= 0 || height <= 0) {
    throw new Error("Invalid image dimensions.");
  }

  const detector = await initializeFaceDetector(config);
  const result = detector.detect(image);

  const findings: PrivacyFinding[] = [];

  for (const detection of result.detections) {
    const box = detection.boundingBox;

    if (!box) continue;

    const left = Math.max(0, box.originX);
    const top = Math.max(0, box.originY);

    const right = Math.min(
      width,
      box.originX + box.width
    );

    const bottom = Math.min(
      height,
      box.originY + box.height
    );

    if (
      ![left, top, right, bottom].every(Number.isFinite) ||
      right <= left ||
      bottom <= top
    ) {
      continue;
    }

    const boundingBox: BoundingBox = {
      x: left / width,
      y: top / height,
      width: (right - left) / width,
      height: (bottom - top) / height
    };

    const score = detection.categories[0]?.score ?? 0;

    const confidence = Number.isFinite(score)
      ? Math.max(0, Math.min(1, score))
      : 0;

    const verification = verifyFaceCandidate(
      boundingBox,
      detection.keypoints,
      confidence,
      width,
      height
    );

    if (config.diagnostics === true) {
      console.debug("[MosaicVision Face Verification]", {
        confidence,
        status: verification.status,
        reasons: verification.reasons
      });
    }

    const supportedFace = verification.status === "supported";
    const faceLabel = supportedFace
      ? "[Face detected]"
      : verification.status === "uncertain"
        ? "[Possible face]"
        : "[Unverified face candidate]";

    findings.push({
      finding_id: crypto.randomUUID(),
      content_id: contentId,
      category: "face",
      display_value: faceLabel,
      confidence,
      severity: "moderate",
      source: "computer_vision",
      bounding_box: boundingBox,
      explanation:
        supportedFace
          ? "A face candidate has supported geometry. Review whether sharing it could expose personal privacy."
          : "An uncertain or unverified face candidate was detected. Review the region manually before applying protection.",
      recommended_actions: supportedFace
        ? ["blur", "mask", "review_manually"]
        : ["review_manually"]
    });
  }

  return findings;
}

export async function disposeFaceDetector(): Promise<void> {
  if (!detectorPromise) return;

  const pending = detectorPromise;
  detectorPromise = null;

  const detector = await pending;
  detector.close();
}
