import {
  detectFaces,
  type FaceDetectorConfig
} from "./faceDetector";

import type {
  BoundingBox,
  PrivacyFinding
} from "./types";

export function calculateIoU(
  a: BoundingBox,
  b: BoundingBox
): number {
  const left = Math.max(a.x, b.x);
  const top = Math.max(a.y, b.y);

  const right = Math.min(
    a.x + a.width,
    b.x + b.width
  );

  const bottom = Math.min(
    a.y + a.height,
    b.y + b.height
  );

  const intersection =
    Math.max(0, right - left) *
    Math.max(0, bottom - top);

  const union =
    a.width * a.height +
    b.width * b.height -
    intersection;

  return union > 0 ? intersection / union : 0;
}

export function calculateContainment(
  a: BoundingBox,
  b: BoundingBox
): number {
  const left = Math.max(a.x, b.x);
  const top = Math.max(a.y, b.y);

  const right = Math.min(
    a.x + a.width,
    b.x + b.width
  );

  const bottom = Math.min(
    a.y + a.height,
    b.y + b.height
  );

  const intersection =
    Math.max(0, right - left) *
    Math.max(0, bottom - top);

  const smallerArea = Math.min(
    a.width * a.height,
    b.width * b.height
  );

  return smallerArea > 0
    ? intersection / smallerArea
    : 0;
}
export function removeDuplicateFaces(
  findings: PrivacyFinding[],
  threshold = 0.35
): PrivacyFinding[] {
  const sorted = [...findings].sort(
    (a, b) => b.confidence - a.confidence
  );

  const accepted: PrivacyFinding[] = [];

  for (const finding of sorted) {
    const box = finding.bounding_box;

    if (!box) continue;

    const duplicate = accepted.some((existing) =>
      existing.bounding_box !== null &&
      (
        calculateIoU(
          box,
          existing.bounding_box
        ) >= threshold ||
        calculateContainment(
          box,
          existing.bounding_box
        ) >= 0.85
      )
    );

    if (!duplicate) {
      accepted.push(finding);
    }
  }

  return accepted;
}

export async function detectFacesMultiScale(
  image: HTMLCanvasElement,
  contentId: string,
  config: FaceDetectorConfig
): Promise<PrivacyFinding[]> {
  const width = image.width;
  const height = image.height;

  if (width <= 0 || height <= 0) {
    throw new Error("Invalid image dimensions.");
  }

  const findings = await detectFaces(
    image,
    contentId,
    config
  );

  const scales = [0.65, 0.4];

  const tile = document.createElement("canvas");
  const context = tile.getContext("2d");

  if (!context) {
    throw new Error("Canvas context unavailable.");
  }

  for (const scale of scales) {
    const tileWidth = Math.max(
      1,
      Math.round(width * scale)
    );

    const tileHeight = Math.max(
      1,
      Math.round(height * scale)
    );

    const stepX = Math.max(
      1,
      Math.floor(tileWidth * 0.65)
    );

    const stepY = Math.max(
      1,
      Math.floor(tileHeight * 0.65)
    );

    const positionsX = new Set<number>();
    const positionsY = new Set<number>();

    for (
      let x = 0;
      x < width - tileWidth;
      x += stepX
    ) {
      positionsX.add(x);
    }

    for (
      let y = 0;
      y < height - tileHeight;
      y += stepY
    ) {
      positionsY.add(y);
    }

    positionsX.add(width - tileWidth);
    positionsY.add(height - tileHeight);

    tile.width = tileWidth;
    tile.height = tileHeight;

    for (const y of positionsY) {
      for (const x of positionsX) {
        context.clearRect(
          0, 0, tileWidth, tileHeight
        );

        context.drawImage(
          image,
          x, y,
          tileWidth, tileHeight,
          0, 0,
          tileWidth, tileHeight
        );

        const tileFindings = await detectFaces(
          tile,
          contentId,
          config
        );

        for (const finding of tileFindings) {
          const box = finding.bounding_box;

          if (!box) continue;

          findings.push({
            ...finding,
            bounding_box: {
              x: (x + box.x * tileWidth) / width,
              y: (y + box.y * tileHeight) / height,
              width: box.width * tileWidth / width,
              height: box.height * tileHeight / height
            }
          });
        }
      }
    }
  }

  return removeDuplicateFaces(findings);
}
