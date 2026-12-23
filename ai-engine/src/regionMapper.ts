// MosaicShield - MosaicVision
// Shared sensitive information to image region mapping

import {
  SENSITIVE_PATTERNS,
  type SensitivePattern
} from "./patterns";

import {
  detectSensitiveInformation
} from "./detector";

import {
  SURROUNDINGS_PATTERNS
} from "./surroundingsPatterns";

import {
  detectSensitiveSurroundings
} from "./surroundingsDetector";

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

type TextDetector = (
  text: string,
  contentId: string
) => PrivacyFinding[];

function isValidBoundingBox(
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

function mergeBoundingBoxes(
  boxes: BoundingBox[]
): BoundingBox | null {

  if (
    boxes.length === 0 ||
    boxes.some(box => !isValidBoundingBox(box))
  ) {
    return null;
  }

  const x = Math.min(
    ...boxes.map(box => box.x)
  );

  const y = Math.min(
    ...boxes.map(box => box.y)
  );

  const right = Math.min(
    1,
    Math.max(
      ...boxes.map(box => box.x + box.width)
    )
  );

  const bottom = Math.min(
    1,
    Math.max(
      ...boxes.map(box => box.y + box.height)
    )
  );

  return {
    x,
    y,
    width: right - x,
    height: bottom - y
  };
}

function mapRegions(
  ocr: OCRResult,
  contentId: string,
  patterns: SensitivePattern[],
  detector: TextDetector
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

  for (const rule of patterns) {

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

      const finding = detector(
        match[0],
        contentId
      ).find(
        item =>
          item.category === rule.category &&
          item.explanation === rule.explanation
      );

      if (!finding) {
        continue;
      }

      detected.add(key);

      const matchedWords = spans.filter(
        span =>
          span.start < end &&
          span.end > start
      );

      let fullyMapped = true;

      for (
        let offset = 0;
        offset < match[0].length;
        offset++
      ) {

        const character = match[0].charAt(offset);

        if (/\s/.test(character)) {
          continue;
        }

        const position = start + offset;

        const covered = matchedWords.some(
          span =>
            span.start <= position &&
            span.end > position
        );

        if (!covered) {
          fullyMapped = false;
          break;
        }
      }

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

        const validConfidences = matchedWords
          .map(span => span.word.confidence)
          .filter(
            confidence =>
              Number.isFinite(confidence) &&
              confidence >= 0 &&
              confidence <= 1
          );

        finding.confidence = Math.min(
          finding.confidence,
          ...validConfidences
        );
      }

      findings.push(finding);
    }
  }

  return findings;
}

// Existing personal information localization.

export function mapSensitiveRegions(
  ocr: OCRResult,
  contentId: string
): PrivacyFinding[] {

  return mapRegions(
    ocr,
    contentId,
    SENSITIVE_PATTERNS,
    detectSensitiveInformation
  );
}

// New sensitive surroundings localization.

export function mapSurroundingsRegions(
  ocr: OCRResult,
  contentId: string
): PrivacyFinding[] {

  return mapRegions(
    ocr,
    contentId,
    SURROUNDINGS_PATTERNS,
    detectSensitiveSurroundings
  );
}
