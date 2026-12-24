import type { SensitiveMatch } from "./sensitiveMatch";
import { isPlausibleSurroundingsMatch } from "./surroundingsContext";
// MosaicShield - MosaicVision
// Sensitive surroundings detection engine

import {
  SURROUNDINGS_PATTERNS
} from "./surroundingsPatterns";

import type {
  PrivacyFinding,
  SensitiveCategory,
  Severity,
  FindingSource,
  ProtectionAction
} from "./types";

function getSurroundingsSeverity(
  category: SensitiveCategory
): Severity {
  switch (category) {
    case "address":
      return "high";

    case "institution":
    case "location_clue":
    case "other":
      return "moderate";

    default:
      return "low";
  }
}

function getMaskedValue(
  category: SensitiveCategory
): string {
  switch (category) {
    case "address":
      return "[Hidden address information]";

    case "institution":
      return "[Hidden institution name]";

    case "location_clue":
      return "[Hidden location clue]";

    case "other":
      return "[Hidden vehicle registration]";

    default:
      return "[Hidden surroundings information]";
  }
}

function getActions(
  source: FindingSource
): ProtectionAction[] {
  if (source === "caption") {
    return [
      "rewrite_caption",
      "review_manually"
    ];
  }

  return ["review_manually"];
}

export function detectSurroundingsMatches(
  text: string,
  contentId: string,
  source: "ocr" | "caption" = "ocr"
): SensitiveMatch[] {

  const findings: SensitiveMatch[] = [];
  const detected = new Set<string>();

  if (!text.trim()) {
    return findings;
  }

  for (const rule of SURROUNDINGS_PATTERNS) {

    const regex = new RegExp(
      rule.pattern.source,
      rule.pattern.flags
    );

    for (const match of text.matchAll(regex)) {

      const value = match[0];

      if (!isPlausibleSurroundingsMatch(
        value,
        rule.category
      )) {
        continue;
      }

      const uniqueKey =
        `${rule.category}:${match.index}:${value.length}`;

      if (detected.has(uniqueKey)) {
        continue;
      }

      detected.add(uniqueKey);

      findings.push({
        start: match.index,
        end: match.index + value.length,
        finding: {
        finding_id: crypto.randomUUID(),
        content_id: contentId,
        category: rule.category,
        display_value: getMaskedValue(
          rule.category
        ),
        confidence: rule.confidence,
        severity: getSurroundingsSeverity(
          rule.category
        ),
        source,
        bounding_box: null,
        explanation: rule.explanation,
        recommended_actions: getActions(source)
        }
      });
    }
  }

  return findings;
}

export function detectSensitiveSurroundings(
  text: string,
  contentId: string,
  source: "ocr" | "caption" = "ocr"
): PrivacyFinding[] {

  return detectSurroundingsMatches(
    text,
    contentId,
    source
  ).map(match => match.finding);

}
