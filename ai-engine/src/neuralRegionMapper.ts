import {
  detectSensitiveMatches
} from "./detector";

import {
  detectSurroundingsMatches
} from "./surroundingsDetector";

import {
  localizeSensitiveSpan
} from "./componentLocalizer";

import type {
  SpatialTextRegion
} from "./spatialText";

import type {
  BoundingBox,
  PrivacyFinding
} from "./types";

function validateBoundingBox(
  box: BoundingBox | null
): BoundingBox | null {

  if (
    !box ||
    ![
      box.x,
      box.y,
      box.width,
      box.height
    ].every(Number.isFinite)
  ) {
    return null;
  }

  if (
    box.x < 0 || box.x >= 1 ||
    box.y < 0 || box.y >= 1 ||
    box.width <= 0 ||
    box.height <= 0 ||
    box.x + box.width > 1.000000001 ||
    box.y + box.height > 1.000000001
  ) {
    return null;
  }

  return {
    x: box.x,
    y: box.y,
    width: Math.min(
      box.width,
      1 - box.x
    ),
    height: Math.min(
      box.height,
      1 - box.y
    )
  };

}

function isContainedWithin(

  inner: BoundingBox,

  outer: BoundingBox

): boolean {

  const epsilon = 0.000000001;

  return (

    inner.x >= outer.x - epsilon &&

    inner.y >= outer.y - epsilon &&

    inner.x + inner.width <=
      outer.x + outer.width + epsilon &&

    inner.y + inner.height <=
      outer.y + outer.height + epsilon

  );

}

export function mapNeuralRegions(

  regions: readonly SpatialTextRegion[],

  contentId: string

): PrivacyFinding[] {

  const findings: PrivacyFinding[] = [];

  for (const region of regions) {

    if (

      typeof region.text !== "string" ||

      !region.text.trim()

    ) {

      continue;

    }

    const parentBox = validateBoundingBox(

      region.bounding_box

    );

    const validConfidence =

      Number.isFinite(region.confidence) &&

      region.confidence >= 0 &&

      region.confidence <= 1;

    const matches = [

      ...detectSensitiveMatches(

        region.text,

        contentId,

        "ocr"

      ),

      ...detectSurroundingsMatches(

        region.text,

        contentId,

        "ocr"

      )

    ];

    for (const match of matches) {

      const finding = match.finding;

      let boundingBox = parentBox;

      if (parentBox && region.components?.length) {

        const localized = validateBoundingBox(

          localizeSensitiveSpan(

            region,

            match.start,

            match.end

          )

        );

        if (

          localized &&

          isContainedWithin(

            localized,

            parentBox

          )

        ) {

          boundingBox = localized;

        }

      }

      findings.push({

        ...finding,

        confidence: validConfidence

          ? Math.min(

              finding.confidence,

              region.confidence

            )

          : 0,

        bounding_box: boundingBox

          ? { ...boundingBox }

          : null,

        recommended_actions: boundingBox

          ? [

              "mask",

              "blur",

              "review_manually"

            ]

          : ["review_manually"]

      });

    }

  }

  return findings;

}
