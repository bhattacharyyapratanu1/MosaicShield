import {
  calculateFindingIoU
} from "./findingDeduplicator";

import type {
  BoundingBox,
  PrivacyFinding
} from "./types";

export interface ProtectiveRegion {

  region_id: string;

  content_id: string;

  category: PrivacyFinding["category"];

  bounding_box: BoundingBox;

  finding_ids: string[];

  confidence: number;

  recommended_actions:
    PrivacyFinding["recommended_actions"];

}

function normalizeBox(
  box: BoundingBox | null
): BoundingBox | null {

  if (
    !box ||
    ![
      box.x,
      box.y,
      box.width,
      box.height
    ].every(Number.isFinite) ||
    box.x < 0 ||
    box.y < 0 ||
    box.x >= 1 ||
    box.y >= 1 ||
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

function unionBoxes(

  a: BoundingBox,
  b: BoundingBox

): BoundingBox {

  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);

  const right = Math.min(

    1,

    Math.max(
      a.x + a.width,
      b.x + b.width
    )

  );

  const bottom = Math.min(

    1,

    Math.max(
      a.y + a.height,
      b.y + b.height
    )

  );

  return {

    x,
    y,

    width: right - x,

    height: bottom - y

  };

}

export function buildProtectiveRegions(

  findings: readonly PrivacyFinding[]

): ProtectiveRegion[] {

  const regions: ProtectiveRegion[] = [];

  const anchors: BoundingBox[] = [];
  const sources: PrivacyFinding["source"][] = [];

  for (const finding of findings) {

    const box = normalizeBox(
      finding.bounding_box
    );

    if (!box) continue;

    const confidence =

      Number.isFinite(finding.confidence)

        ? Math.max(
            0,
            Math.min(1, finding.confidence)
          )

        : 0;

    let bestIndex = -1;

    let bestOverlap = 0;

    if (finding.source === "ocr") {

      for (
        let index = 0;
        index < regions.length;
        index++
      ) {

        const existing = regions[index];

        const anchor = anchors[index];

        if (
          !existing ||
          !anchor ||
          sources[index] !== "ocr" ||
          existing.content_id !== finding.content_id ||
          existing.category !== finding.category
        ) {

          continue;

        }

        const overlap = calculateFindingIoU(
          anchor,
          box
        );

        if (
          overlap >= 0.75 &&
          overlap > bestOverlap
        ) {

          bestOverlap = overlap;

          bestIndex = index;

        }

      }

    }

    const existing = regions[bestIndex];

    if (existing) {

      existing.bounding_box = unionBoxes(
        existing.bounding_box,
        box
      );

      existing.finding_ids = [

        ...new Set([
          ...existing.finding_ids,
          finding.finding_id
        ])

      ];

      existing.confidence = Math.max(
        existing.confidence,
        confidence
      );

      existing.recommended_actions = [

        ...new Set([
          ...existing.recommended_actions,
          ...finding.recommended_actions
        ])

      ];

      continue;

    }

    regions.push({

      region_id: crypto.randomUUID(),

      content_id: finding.content_id,

      category: finding.category,

      bounding_box: { ...box },

      finding_ids: [finding.finding_id],

      confidence,

      recommended_actions: [
        ...finding.recommended_actions
      ]

    });

    anchors.push({ ...box });
    sources.push(finding.source);

  }

  return regions;

}
