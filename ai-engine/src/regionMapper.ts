// MosaicShield - MosaicVision
// Sensitive information to image region mapping

import { SENSITIVE_PATTERNS } from "./patterns";

import {
  detectSensitiveInformation
} from "./detector";

import type {
  OCRResult,
  OCRWord,
  BoundingBox,
  PrivacyFinding
} from "./types";

interface WordSpan {
  word: OCRWord;
  start: number;
  end: number;
}

function mergeBoundingBoxes(
  boxes: BoundingBox[]
): BoundingBox | null {

  if (boxes.length === 0) {
    return null;
  }

  const x = Math.min(
    ...boxes.map(box => box.x)
  );

  const y = Math.min(
    ...boxes.map(box => box.y)
  );

  const right = Math.max(
    ...boxes.map(box => box.x + box.width)
  );

  const bottom = Math.max(
    ...boxes.map(box => box.y + box.height)
  );

  return {
    x,
    y,
    width: right - x,
    height: bottom - y
  };
}

export function mapSensitiveRegions(
  ocr: OCRResult,
  contentId: string
): PrivacyFinding[] {

  const spans: WordSpan[] = [];

  let searchPosition = 0;

  for (const word of ocr.words) {

    if (!word.text.trim()) {
      continue;
    }

    const start = ocr.text.indexOf(
      word.text,
      searchPosition
    );

    if (start === -1) {
      continue;
    }

    const end = start + word.text.length;

    spans.push({
      word,
      start,
      end
    });

    searchPosition = end;

  }

  const findings: PrivacyFinding[] = [];

  const detected = new Set<string>();

  for (const rule of SENSITIVE_PATTERNS) {

    const regex = new RegExp(
      rule.pattern.source,
      rule.pattern.flags
    );

    for (const match of ocr.text.matchAll(regex)) {

      const start = match.index;
      const end = start + match[0].length;

      const key =
        `${rule.category}:${start}:${end}`;

      if (detected.has(key)) {
        continue;
      }

      detected.add(key);

      const finding = detectSensitiveInformation(
        match[0],
        contentId,
        "ocr"
      ).find(
        item => item.category === rule.category
      );

      if (!finding) {
        continue;
      }

      const matchedWords = spans.filter(
        span =>
          span.start < end &&
          span.end > start
      );

      const fullyMapped = Array.from(
        match[0]
      ).every((character, offset) => {

        if (/\s/.test(character)) {
          return true;
        }

        const position = start + offset;

        return matchedWords.some(
          span =>
            span.start <= position &&
            span.end > position
        );

      });

      const boundingBox = fullyMapped
        ? mergeBoundingBoxes(
            matchedWords.map(
              span => span.word.bounding_box
            )
          )
        : null;

      if (boundingBox) {

        finding.bounding_box = boundingBox;

        finding.recommended_actions = [
          "mask",
          "blur",
          "review_manually"
        ];

        finding.confidence = Math.min(
          finding.confidence,
          ...matchedWords.map(
            span => span.word.confidence
          )
        );

      }

      findings.push(finding);

    }

  }

  return findings;
}
