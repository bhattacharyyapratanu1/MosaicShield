// MosaicShield - MosaicVision
// Preserve OCR text offsets while separating unrelated regions

import {
  canGroupTraditionalWords
} from "./traditionalSpatialText";

import type {
  SpatialGroupingOptions
} from "./traditionalSpatialText";

import type {
  OCRResult,
  OCRWord
} from "./types";

interface LocatedWord {
  word: OCRWord;
  start: number;
  end: number;
}

export function separateSpatialText(
  ocr: OCRResult,
  options: SpatialGroupingOptions = {}
): OCRResult {

  const located: LocatedWord[] = [];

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

    located.push({
      word,
      start,
      end
    });

    searchPosition = end;
  }

  const characters = ocr.text.split("");

  for (let i = 1; i < located.length; i++) {

    const previous = located[i - 1]!;
    const current = located[i]!;

    const separator = ocr.text.slice(
      previous.end,
      current.start
    );

    if (
      !separator ||
      !/^[ \t]+$/.test(separator)
    ) {
      continue;
    }

    if (
      canGroupTraditionalWords(
        previous.word,
        current.word,
        options
      )
    ) {
      continue;
    }

    characters[previous.end] = "\n";
  }

  return {
    ...ocr,
    text: characters.join("")
  };
}
