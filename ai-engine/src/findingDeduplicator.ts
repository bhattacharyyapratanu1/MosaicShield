import type {
  BoundingBox,
  PrivacyFinding
} from "./types";

function isValidBox(
  box: BoundingBox | null
): box is BoundingBox {

  return box !== null &&
    [
      box.x,
      box.y,
      box.width,
      box.height
    ].every(Number.isFinite) &&
    box.x >= 0 && box.x < 1 &&
    box.y >= 0 && box.y < 1 &&
    box.width > 0 &&
    box.height > 0 &&
    box.x + box.width <= 1.000000001 &&
    box.y + box.height <= 1.000000001;

}

function intersectionArea(
  a: BoundingBox,
  b: BoundingBox
): number {

  const width = Math.max(
    0,
    Math.min(
      a.x + a.width,
      b.x + b.width
    ) - Math.max(a.x, b.x)
  );

  const height = Math.max(
    0,
    Math.min(
      a.y + a.height,
      b.y + b.height
    ) - Math.max(a.y, b.y)
  );

  return width * height;

}

export function calculateFindingIoU(
  a: BoundingBox,
  b: BoundingBox
): number {

  if (!isValidBox(a) || !isValidBox(b)) {
    return 0;
  }

  const intersection = intersectionArea(a, b);

  const union =
    a.width * a.height +
    b.width * b.height -
    intersection;

  return union > 0
    ? intersection / union
    : 0;

}

function hasCompatibleGeometry(
  a: BoundingBox,
  b: BoundingBox
): boolean {

  if (!isValidBox(a) || !isValidBox(b)) {
    return false;
  }

  const iou = calculateFindingIoU(a, b);

  if (iou >= 0.75) return true;
  if (iou < 0.60) return false;

  const smallerArea = Math.min(
    a.width * a.height,
    b.width * b.height
  );

  const containment = intersectionArea(a, b) / smallerArea;

  const widthSimilarity =
    Math.min(a.width, b.width) / Math.max(a.width, b.width);

  const heightSimilarity =
    Math.min(a.height, b.height) / Math.max(a.height, b.height);

  return containment >= 0.95 &&
    widthSimilarity >= 0.80 &&
    heightSimilarity >= 0.60;

}

function mergeBoxes(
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

function cloneFinding(
  finding: PrivacyFinding
): PrivacyFinding {

  return {
    ...finding,
    bounding_box: finding.bounding_box
      ? { ...finding.bounding_box }
      : null,
    recommended_actions: [
      ...finding.recommended_actions
    ]
  };

}

function areOverlappingFindings(
  a: PrivacyFinding,
  b: PrivacyFinding
): boolean {

  if (
    a.content_id !== b.content_id ||
    a.category !== b.category ||
    a.source !== "ocr" ||
    b.source !== "ocr" ||
    a.display_value !== b.display_value ||
    a.explanation !== b.explanation ||
    a.severity !== b.severity ||
    !isValidBox(a.bounding_box) ||
    !isValidBox(b.bounding_box)
  ) {
    return false;
  }

  return hasCompatibleGeometry(
    a.bounding_box,
    b.bounding_box
  );

}

export function combineOCRFindings(
  traditional: readonly PrivacyFinding[],
  neural: readonly PrivacyFinding[]
): PrivacyFinding[] {

  const combined = traditional.map(cloneFinding);

  const matchedTraditional = new Set<number>();

  for (const incoming of neural) {

    let bestIndex = -1;
    let bestOverlap = 0;

    for (
      let index = 0;
      index < traditional.length;
      index++
    ) {

      if (matchedTraditional.has(index)) {
        continue;
      }

      const existing = combined[index];

      if (
        !existing ||
        !areOverlappingFindings(
          existing,
          incoming
        ) ||
        !existing.bounding_box ||
        !incoming.bounding_box
      ) {
        continue;
      }

      const overlap = calculateFindingIoU(
        existing.bounding_box,
        incoming.bounding_box
      );

      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestIndex = index;
      }

    }

    const existing = combined[bestIndex];

    if (
      bestIndex < 0 ||
      !existing ||
      !existing.bounding_box ||
      !incoming.bounding_box
    ) {

      combined.push(cloneFinding(incoming));
      continue;

    }

    matchedTraditional.add(bestIndex);

    const preferred =
      incoming.confidence > existing.confidence
        ? incoming
        : existing;

    combined[bestIndex] = {
      ...preferred,

      finding_id: existing.finding_id,

      bounding_box: mergeBoxes(
        existing.bounding_box,
        incoming.bounding_box
      ),

      recommended_actions: [
        ...new Set([
          ...existing.recommended_actions,
          ...incoming.recommended_actions
        ])
      ]
    };

  }

  return combined;

}

export function consolidateOCRFindings(
  findings: readonly PrivacyFinding[]
): PrivacyFinding[] {
  const consolidated: PrivacyFinding[] = [];
  const anchors: PrivacyFinding[] = [];
  const members: PrivacyFinding[][] = [];

  for (const incoming of findings) {
    let bestIndex = -1;
    let bestOverlap = 0;

    if (incoming.source === "ocr" && isValidBox(incoming.bounding_box)) {
      for (let index = 0; index < anchors.length; index++) {
        const anchor = anchors[index];
        const group = members[index];

        if (!anchor || !group || !anchor.bounding_box) continue;
        if (anchor.display_value !== incoming.display_value) continue;
        if (!areOverlappingFindings(anchor, incoming)) continue;
        if (!group.every(member => areOverlappingFindings(member, incoming))) continue;

        const overlap = calculateFindingIoU(anchor.bounding_box, incoming.bounding_box);

        if (overlap > bestOverlap) {
          bestOverlap = overlap;
          bestIndex = index;
        }
      }
    }

    const existing = consolidated[bestIndex];
    const group = members[bestIndex];

    if (!existing || !group || !existing.bounding_box || !incoming.bounding_box) {
      consolidated.push(cloneFinding(incoming));
      anchors.push(cloneFinding(incoming));
      members.push([cloneFinding(incoming)]);
      continue;
    }

    const preferred = incoming.confidence > existing.confidence ? incoming : existing;

    consolidated[bestIndex] = {
      ...preferred,
      finding_id: existing.finding_id,
      bounding_box: mergeBoxes(existing.bounding_box, incoming.bounding_box),
      recommended_actions: [...new Set([
        ...existing.recommended_actions,
        ...incoming.recommended_actions
      ])]
    };

    group.push(cloneFinding(incoming));
  }

  return consolidated;
}
