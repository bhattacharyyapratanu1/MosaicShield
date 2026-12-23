// MosaicShield - MosaicVision
// Contextual filtering for surroundings recognition

import type { SensitiveCategory } from "./types";

const GENERIC_INSTITUTION_WORDS = new Set([
  "a", "an", "the", "my", "our", "your",
  "his", "her", "their", "to", "from",
  "at", "in", "near", "going", "went",
  "back", "high", "primary", "secondary",
  "local", "nearest", "new", "old",
  "this", "that", "for", "of", "and"
]);

const GENERIC_LOCATION_WORDS = new Set([
  "a", "an", "the", "this", "that",
  "my", "our", "your", "on", "in",
  "at", "across", "along", "down",
  "up", "near", "main", "busy",
  "empty", "long", "wide", "narrow",
  "cross", "crossing", "walking",
  "walk", "driving", "drive",
  "went", "going", "to", "from"
]);

export function isPlausibleSurroundingsMatch(
  value: string,
  category: SensitiveCategory
): boolean {

  const normalized = value
    .trim()
    .replace(/[ \t]+/g, " ");

  if (!normalized) {
    return false;
  }

  const words = normalized
    .toLowerCase()
    .split(" ");

  if (category === "institution") {

    const suffix = words[words.length - 1];

    if (
      suffix &&
      ["school", "college", "university",
       "institute", "academy",
       "vidyalaya", "vidyalay", "vidyalayam",
       "vidyapeeth", "mahavidyalaya",
       "madrasa", "madrasah", "pathshala"].includes(suffix)
    ) {

      const nameWords = words.slice(0, -1);

      return nameWords.some(
        word => !GENERIC_INSTITUTION_WORDS.has(word)
      );
    }
  }

  if (category === "location_clue") {

    const suffix = words[words.length - 1];

    if (
      suffix &&
      ["road", "street", "lane", "avenue",
       "marg", "sarani"].includes(suffix)
    ) {

      const nameWords = words.slice(0, -1);

      return nameWords.some(
        word => !GENERIC_LOCATION_WORDS.has(word)
      );
    }
  }

  return true;
}
