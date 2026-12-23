import type { BoundingBox } from "./types";

export interface Point {
  x: number;
  y: number;
}

export interface RotationGeometry {
  sourceWidth: number;
  sourceHeight: number;
  rotatedWidth: number;
  rotatedHeight: number;
  angleDegrees: number;
  cos: number;
  sin: number;
}

export function createRotationGeometry(
  width: number,
  height: number,
  angleDegrees: number
): RotationGeometry {

  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    !Number.isFinite(angleDegrees) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error("Invalid rotation geometry.");
  }

  const radians = angleDegrees * Math.PI / 180;

  const rawCos = Math.cos(radians);
  const rawSin = Math.sin(radians);

  const cos = Math.abs(rawCos) < 1e-10
    ? 0
    : rawCos;

  const sin = Math.abs(rawSin) < 1e-10
    ? 0
    : rawSin;

  const rotatedWidth = Math.ceil(
    Math.abs(width * cos) +
    Math.abs(height * sin)
  );

  const rotatedHeight = Math.ceil(
    Math.abs(width * sin) +
    Math.abs(height * cos)
  );

  return {
    sourceWidth: width,
    sourceHeight: height,
    rotatedWidth,
    rotatedHeight,
    angleDegrees,
    cos,
    sin
  };

}

export function rotatePoint(
  point: Point,
  geometry: RotationGeometry
): Point {

  const x = point.x - geometry.sourceWidth / 2;
  const y = point.y - geometry.sourceHeight / 2;

  return {
    x:
      x * geometry.cos -
      y * geometry.sin +
      geometry.rotatedWidth / 2,

    y:
      x * geometry.sin +
      y * geometry.cos +
      geometry.rotatedHeight / 2
  };

}

export function restorePoint(
  point: Point,
  geometry: RotationGeometry
): Point {

  const x = point.x - geometry.rotatedWidth / 2;
  const y = point.y - geometry.rotatedHeight / 2;

  return {
    x:
      x * geometry.cos +
      y * geometry.sin +
      geometry.sourceWidth / 2,

    y:
      -x * geometry.sin +
      y * geometry.cos +
      geometry.sourceHeight / 2
  };

}

export function restoreRotatedBox(
  box: BoundingBox,
  geometry: RotationGeometry
): BoundingBox | null {

  if (
    ![
      box.x,
      box.y,
      box.width,
      box.height
    ].every(Number.isFinite) ||
    box.x < 0 ||
    box.y < 0 ||
    box.width <= 0 ||
    box.height <= 0 ||
    box.x + box.width > 1.000000001 ||
    box.y + box.height > 1.000000001
  ) {
    return null;
  }

  const left =
    box.x * geometry.rotatedWidth;

  const top =
    box.y * geometry.rotatedHeight;

  const right =
    (box.x + box.width) *
    geometry.rotatedWidth;

  const bottom =
    (box.y + box.height) *
    geometry.rotatedHeight;

  const corners = [

    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom }

  ].map(point =>
    restorePoint(point, geometry)
  );

  const xs = corners.map(point => point.x);
  const ys = corners.map(point => point.y);

  const x1 = Math.max(
    0, Math.min(...xs)
  );

  const y1 = Math.max(
    0, Math.min(...ys)
  );

  const x2 = Math.min(
    geometry.sourceWidth,
    Math.max(...xs)
  );

  const y2 = Math.min(
    geometry.sourceHeight,
    Math.max(...ys)
  );

  if (x2 <= x1 || y2 <= y1) {
    return null;
  }

  return {
    x: x1 / geometry.sourceWidth,
    y: y1 / geometry.sourceHeight,
    width: (x2 - x1) / geometry.sourceWidth,
    height: (y2 - y1) / geometry.sourceHeight
  };

}
