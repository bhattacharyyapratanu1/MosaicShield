import type {
  BoundingBox
} from "./types";

import {
  restorePoint
} from "./rotationGeometry";

import type {
  Point,
  RotationGeometry
} from "./rotationGeometry";

export type TextPolygon = Point[];

export function calculatePolygonArea(
  polygon: readonly Point[]
): number {

  if (
    polygon.length < 3 ||
    polygon.some(point =>
      !Number.isFinite(point.x) ||
      !Number.isFinite(point.y)
    )
  ) {
    return 0;
  }

  let area = 0;

  for (let i = 0; i < polygon.length; i++) {

    const current = polygon[i]!;
    const next =
      polygon[(i + 1) % polygon.length]!;

    area +=
      current.x * next.y -
      next.x * current.y;

  }

  return Math.abs(area) / 2;

}

export function normalizeTextPolygon(
  points: number[][],
  width: number,
  height: number
): TextPolygon | null {

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    !Array.isArray(points) ||
    points.length !== 4
  ) {
    return null;
  }

  if (!points.every(point =>
    Array.isArray(point) &&
    point.length === 2 &&
    point.every(Number.isFinite)
  )) {
    return null;
  }

  const polygon = points.map(point => ({
    x: point[0]! / width,
    y: point[1]! / height
  }));

  return calculatePolygonArea(polygon) > 0
    ? polygon
    : null;

}

export function polygonToBoundingBox(
  polygon: readonly Point[]
): BoundingBox | null {

  if (calculatePolygonArea(polygon) <= 0) {
    return null;
  }

  const xs = polygon.map(point => point.x);
  const ys = polygon.map(point => point.y);

  const left = Math.max(
    0, Math.min(...xs)
  );

  const top = Math.max(
    0, Math.min(...ys)
  );

  const right = Math.min(
    1, Math.max(...xs)
  );

  const bottom = Math.min(
    1, Math.max(...ys)
  );

  if (right <= left || bottom <= top) {
    return null;
  }

  return {
    x: left,
    y: top,
    width: right - left,
    height: bottom - top
  };

}

export function restoreTextPolygon(
  polygon: readonly Point[],
  geometry: RotationGeometry
): TextPolygon | null {

  if (
    calculatePolygonArea(polygon) <= 0 ||
    ![
      geometry.sourceWidth,
      geometry.sourceHeight,
      geometry.rotatedWidth,
      geometry.rotatedHeight
    ].every(value =>
      Number.isFinite(value) && value > 0
    ) ||
    !Number.isFinite(geometry.cos) ||
    !Number.isFinite(geometry.sin)
  ) {
    return null;
  }

  const restored = polygon.map(point => {

    const original = restorePoint({

      x: point.x * geometry.rotatedWidth,

      y: point.y * geometry.rotatedHeight

    }, geometry);

    return {

      x: original.x / geometry.sourceWidth,

      y: original.y / geometry.sourceHeight

    };

  });

  if (!polygonToBoundingBox(restored)) {
    return null;
  }

  return restored;

}
