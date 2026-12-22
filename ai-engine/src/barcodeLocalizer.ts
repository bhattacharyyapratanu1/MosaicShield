import {
  BarcodeFormat
} from "@zxing/library";

import type {
  ResultPoint
} from "@zxing/library";

import type {
  BoundingBox
} from "./types";

export function localizeBarcode(
  points: ResultPoint[],
  format: BarcodeFormat,
  width: number,
  height: number
): BoundingBox | null {

  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return null;
  }

  // Only use formats that provide
  // sufficient two-dimensional points.

  if (
    format !== BarcodeFormat.DATA_MATRIX &&
    format !== BarcodeFormat.PDF_417
  ) {
    return null;
  }

  const validPoints = points
    .filter(point => point != null)
    .map(point => ({
      x: point.getX(),
      y: point.getY()
    }))
    .filter(point =>
      Number.isFinite(point.x) &&
      Number.isFinite(point.y)
    );

  if (validPoints.length < 4) {
    return null;
  }

  const minX = Math.min(
    ...validPoints.map(point => point.x)
  );

  const minY = Math.min(
    ...validPoints.map(point => point.y)
  );

  const maxX = Math.max(
    ...validPoints.map(point => point.x)
  );

  const maxY = Math.max(
    ...validPoints.map(point => point.y)
  );

  if (
    maxX <= minX ||
    maxY <= minY
  ) {
    return null;
  }

  // Add a conservative margin around
  // the detected barcode region.

  const paddingX = Math.max(
    4,
    (maxX - minX) * 0.08
  );

  const paddingY = Math.max(
    4,
    (maxY - minY) * 0.08
  );

  const left = Math.max(
    0,
    minX - paddingX
  );

  const top = Math.max(
    0,
    minY - paddingY
  );

  const right = Math.min(
    width,
    maxX + paddingX
  );

  const bottom = Math.min(
    height,
    maxY + paddingY
  );

  if (
    right <= left ||
    bottom <= top
  ) {
    return null;
  }

  return {
    x: left / width,
    y: top / height,
    width: (right - left) / width,
    height: (bottom - top) / height
  };

}
