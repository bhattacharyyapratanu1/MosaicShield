// MosaicShield - MosaicVision
// Geometry-aware traditional OCR text grouping

import type {
  BoundingBox,
  OCRWord
} from "./types";

export interface SpatialGroupingOptions {
  aspectRatio?: number;
  minimumVerticalOverlap?: number;
  maximumGapHeightRatio?: number;
  maximumHorizontalGap?: number;
}

export function isValidSpatialBox(
  box: BoundingBox
): boolean {

  return [
    box.x,
    box.y,
    box.width,
    box.height
  ].every(Number.isFinite)
    && box.x >= 0
    && box.y >= 0
    && box.width > 0
    && box.height > 0
    && box.x + box.width <= 1.000000001
    && box.y + box.height <= 1.000000001;
}

export function calculateVerticalOverlap(
  first: BoundingBox,
  second: BoundingBox
): number {

  if (
    !isValidSpatialBox(first) ||
    !isValidSpatialBox(second)
  ) {
    return 0;
  }

  const overlap = Math.max(
    0,
    Math.min(
      first.y + first.height,
      second.y + second.height
    ) - Math.max(first.y, second.y)
  );

  return overlap / Math.min(
    first.height,
    second.height
  );
}

export function calculateHorizontalGap(
  first: BoundingBox,
  second: BoundingBox
): number {

  return second.x -
    (first.x + first.width);
}

export function canGroupTraditionalWords(
  first: OCRWord,
  second: OCRWord,
  options: SpatialGroupingOptions = {}
): boolean {

  const a = first.bounding_box;
  const b = second.bounding_box;

  if (
    !first.text.trim() ||
    !second.text.trim() ||
    !isValidSpatialBox(a) ||
    !isValidSpatialBox(b)
  ) {
    return false;
  }

  const aspectRatio =
    options.aspectRatio ?? 1;

  const minimumOverlap =
    options.minimumVerticalOverlap ?? 0.45;

  const gapHeightRatio =
    options.maximumGapHeightRatio ?? 1.5;

  const maximumGap =
    options.maximumHorizontalGap ?? 0.06;

  if (
    !Number.isFinite(aspectRatio) ||
    aspectRatio <= 0 ||
    !Number.isFinite(minimumOverlap) ||
    minimumOverlap < 0 ||
    minimumOverlap > 1 ||
    !Number.isFinite(gapHeightRatio) ||
    gapHeightRatio < 0 ||
    !Number.isFinite(maximumGap) ||
    maximumGap < 0
  ) {
    return false;
  }

  const verticalOverlap =
    calculateVerticalOverlap(a, b);

  if (verticalOverlap < minimumOverlap) {
    return false;
  }

  const heightRatio =
    Math.min(a.height, b.height) /
    Math.max(a.height, b.height);

  if (heightRatio < 0.35) {
    return false;
  }

  const gap = calculateHorizontalGap(a, b);

  const permittedOverlap =
    Math.min(a.width, b.width) * 0.20;

  if (gap < -permittedOverlap) {
    return false;
  }

  const adaptiveGap = Math.min(
    maximumGap,
    Math.max(a.height, b.height) *
      gapHeightRatio / aspectRatio
  );

  return gap <= adaptiveGap + 1e-9;
}

export function groupTraditionalWords(
  words: readonly OCRWord[],
  options: SpatialGroupingOptions = {}
): OCRWord[][] {

  const groups: OCRWord[][] = [];

  let current: OCRWord[] = [];

  for (const word of words) {

    if (
      !word.text.trim() ||
      !isValidSpatialBox(word.bounding_box)
    ) {

      if (current.length > 0) {
        groups.push(current);
        current = [];
      }

      continue;
    }

    const previous =
      current[current.length - 1];

    if (
      previous &&
      !canGroupTraditionalWords(
        previous,
        word,
        options
      )
    ) {
      groups.push(current);
      current = [];
    }

    current.push(word);
  }

  if (current.length > 0) {
    groups.push(current);
  }

  return groups;
}
