import {
  areSimilarOCRTexts
} from "./textSimilarity";

import type {
  BoundingBox
} from "./types";

import type {
  MultiAngleTextRegion
} from "./multiAngleOCR";

export function normalizeRegionText(
  text: string
): string {

  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/gu, " ")
    .trim();

}

function isValidBox(
  box: BoundingBox
): boolean {

  return [

    box.x,
    box.y,
    box.width,
    box.height

  ].every(Number.isFinite) &&

    box.x >= 0 &&
    box.y >= 0 &&
    box.width > 0 &&
    box.height > 0 &&
    box.x + box.width <= 1.000000001 &&
    box.y + box.height <= 1.000000001;

}

export function calculateTextRegionIoU(
  a: BoundingBox,
  b: BoundingBox
): number {

  if (!isValidBox(a) || !isValidBox(b)) {
    return 0;
  }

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

  return union > 0
    ? intersection / union
    : 0;

}

export function calculateTextContainment(
  a: BoundingBox,
  b: BoundingBox
): number {

  if (!isValidBox(a) || !isValidBox(b)) {
    return 0;
  }

  const intersectionWidth = Math.max(

    0,

    Math.min(
      a.x + a.width,
      b.x + b.width
    ) -

    Math.max(a.x, b.x)

  );

  const intersectionHeight = Math.max(

    0,

    Math.min(
      a.y + a.height,
      b.y + b.height
    ) -

    Math.max(a.y, b.y)

  );

  const smallerArea = Math.min(

    a.width * a.height,
    b.width * b.height

  );

  return smallerArea > 0

    ? intersectionWidth *
      intersectionHeight /
      smallerArea

    : 0;

}

export function removeDuplicateTextRegions(
  regions: readonly MultiAngleTextRegion[]
): MultiAngleTextRegion[] {

  const sorted = [...regions].sort(

    (a, b) =>

      b.confidence - a.confidence ||

      Math.abs(a.angleDegrees) -
      Math.abs(b.angleDegrees)

  );

  const accepted: MultiAngleTextRegion[] = [];

  for (const region of sorted) {

    const text = normalizeRegionText(
      region.text
    );

    if (
      !text ||
      !isValidBox(region.bounding_box) ||
      !Number.isFinite(region.confidence) ||
      region.confidence < 0 ||
      region.confidence > 1 ||
      !Number.isFinite(region.angleDegrees)
    ) {
      continue;
    }

    const duplicate = accepted.some(existing => {

      const existingText =
        normalizeRegionText(existing.text);

      const exactMatch = text === existingText;

      if (
        !exactMatch &&
        !areSimilarOCRTexts(text, existingText)
      ) {
        return false;
      }

      const iou = calculateTextRegionIoU(

        region.bounding_box,
        existing.bounding_box

      );

      const containment =
        calculateTextContainment(

          region.bounding_box,
          existing.bounding_box

        );

      if (exactMatch) {

        return iou >= 0.45 ||
               containment >= 0.90;

      }

      // Approximate OCR matches require stronger
      // spatial evidence to avoid losing distinct text.

      return iou >= 0.75 &&
             containment >= 0.85;

    });

    if (!duplicate) {

      accepted.push({

        ...region,

        bounding_box: {
          ...region.bounding_box
        }

      });

    }

  }

  return accepted.sort(

    (a, b) =>

      a.bounding_box.y - b.bounding_box.y ||

      a.bounding_box.x - b.bounding_box.x

  );

}
