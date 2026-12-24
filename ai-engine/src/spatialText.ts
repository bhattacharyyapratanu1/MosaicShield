import {
  normalizeTextPolygon
} from "./polygonGeometry";

import type {
  TextPolygon
} from "./polygonGeometry";

import type { BoundingBox } from "./types";

export interface NeuralTextRegion {
  text: string;
  mean: number;
  box: number[][];
}

export interface SpatialTextComponent {

  text: string;

  confidence: number;

  bounding_box: BoundingBox;

  polygons?: TextPolygon[];

}

export interface SpatialTextRegion {
  components?: SpatialTextComponent[];
  text: string;
  confidence: number;
  bounding_box: BoundingBox;
  polygons?: TextPolygon[];
}

export function reconstructSpatialText(
  regions: NeuralTextRegion[],
  width: number,
  height: number
): SpatialTextRegion[] {

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error("Invalid image dimensions.");
  }

  const normalized: SpatialTextRegion[] = [];

  for (const region of regions) {

    if (
      typeof region.text !== "string" ||
      !region.text.trim() ||
      !Number.isFinite(region.mean) ||
      region.mean < 0 ||
      region.mean > 1 ||
      !Array.isArray(region.box) ||
      region.box.length !== 4
    ) {
      continue;
    }

    if (
      !region.box.every(
        point =>
          Array.isArray(point) &&
          point.length === 2 &&
          point.every(Number.isFinite)
      )
    ) {
      continue;
    }

    const xs = region.box.map(point => point[0]!);
    const ys = region.box.map(point => point[1]!);

    const left = Math.max(
      0, Math.min(...xs)
    );

    const top = Math.max(
      0, Math.min(...ys)
    );

    const right = Math.min(
      width, Math.max(...xs)
    );

    const bottom = Math.min(
      height, Math.max(...ys)
    );

    if (right <= left || bottom <= top) {
      continue;
    }

    const polygon = normalizeTextPolygon(
      region.box,
      width,
      height
    );

    const component: SpatialTextComponent = {

      text: region.text.trim(),

      confidence: region.mean,

      bounding_box: {
        x: left / width,
        y: top / height,
        width: (right - left) / width,
        height: (bottom - top) / height
      },

      ...(polygon ? { polygons: [polygon] } : {})

    };

    normalized.push({

      components: [component],
      text: region.text.trim(),
      confidence: region.mean,
      ...(polygon ? { polygons: [polygon] } : {}),
      bounding_box: {
        x: left / width,
        y: top / height,
        width: (right - left) / width,
        height: (bottom - top) / height
      }
    });

  }

  normalized.sort(
    (a, b) =>
      a.bounding_box.x - b.bounding_box.x ||
      a.bounding_box.y - b.bounding_box.y
  );

  const merged: SpatialTextRegion[] = [];

  for (const region of normalized) {

    const b = region.bounding_box;

    let bestIndex = -1;
    let bestScore = Infinity;

    for (let i = 0; i < merged.length; i++) {

      const candidate = merged[i]!;
      const a = candidate.bounding_box;

      const gap = b.x - (a.x + a.width);

      const overlap = Math.min(
        a.y + a.height,
        b.y + b.height
      ) - Math.max(a.y, b.y);

      const overlapRatio =
        Math.max(0, overlap) /
        Math.min(a.height, b.height);

      const maxGap =
        Math.min(
          0.05,
          Math.max(a.height, b.height) *
          height / width * 1.5
        );

      const maxOverlap =
        Math.min(a.width, b.width) * 0.20;

      if (
        overlapRatio >= 0.45 &&
        gap >= -maxOverlap &&
        gap <= maxGap
      ) {

        const score =
          Math.abs(gap) +
          (1 - overlapRatio) * 0.05;

        if (score < bestScore) {
          bestScore = score;
          bestIndex = i;
        }

      }

    }

    if (bestIndex === -1) {

      merged.push({
        ...region,
        bounding_box: { ...b }
      });

      continue;

    }

    const target = merged[bestIndex]!;
    const a = target.bounding_box;

    const left = Math.min(a.x, b.x);
    const top = Math.min(a.y, b.y);

    const right = Math.max(
      a.x + a.width,
      b.x + b.width
    );

    const bottom = Math.max(
      a.y + a.height,
      b.y + b.height
    );

    target.text += " " + region.text;

    if (target.components && region.components) {

      target.components = [

        ...target.components,

        ...region.components

      ];

    } else {

      delete target.components;

    }

    if (target.polygons && region.polygons) {

      target.polygons = [
        ...target.polygons,
        ...region.polygons
      ];

    } else {

      delete target.polygons;

    }

    target.confidence = Math.min(
      target.confidence,
      region.confidence
    );

    target.bounding_box = {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top
    };

  }

  return merged.sort(
    (a, b) =>
      a.bounding_box.y - b.bounding_box.y ||
      a.bounding_box.x - b.bounding_box.x
  );

}
