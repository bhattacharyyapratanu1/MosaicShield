import type { SensitiveMatch } from "./sensitiveMatch";

// MosaicShield - MosaicVision
// Sensitive information detection engine

import { SENSITIVE_PATTERNS } from "./patterns";

import type {
  PrivacyFinding,
  SensitiveCategory,
  Severity,
  FindingSource,
  ProtectionAction
} from "./types";

// Mask sensitive values before displaying them.
export function maskSensitiveValue(
  value: string,
  category: SensitiveCategory
): string {
  switch (category) {
    case "email":
      return "[Hidden email address]";

    case "phone_number":
      return "[Hidden phone number]";

    case "identity_document":
      return "[Hidden identity number]";

    case "student_id":
      return "[Hidden student ID]";

    default:
      return "[Hidden sensitive information]";
  }
}

// Assign preliminary privacy severity.
function getSeverity(
  category: SensitiveCategory
): Severity {
  switch (category) {
    case "identity_document":
    case "financial_information":
    case "gps_metadata":
      return "critical";

    case "phone_number":
    case "student_id":
    case "address":
      return "high";

    case "email":
    case "personal_name":
    case "institution":
      return "moderate";

    default:
      return "low";
  }
}

// Recommend protection based on the finding source.
function getRecommendedActions(
  source: FindingSource
): ProtectionAction[] {
  if (source === "caption") {
    return ["rewrite_caption", "review_manually"];
  }

  if (source === "metadata") {
    return ["remove_metadata", "review_manually"];
  }

  // No image coordinates are available at this stage.
  return ["review_manually"];
}

// Detect sensitive information in extracted text.
export function detectSensitiveMatches(
  text: string,
  contentId: string,
  source: FindingSource = "ocr"
): SensitiveMatch[] {
  const findings: SensitiveMatch[] = [];
  const detected = new Set<string>();

  if (!text.trim()) {
    return findings;
  }

  for (const rule of SENSITIVE_PATTERNS) {
    const regex = new RegExp(
      rule.pattern.source,
      rule.pattern.flags
    );

    for (const match of text.matchAll(regex)) {
      const value = match[0];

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
        display_value: maskSensitiveValue(
          value,
          rule.category
        ),
        confidence: rule.confidence,
        severity: getSeverity(rule.category),
        source,
        bounding_box: null,
        explanation: rule.explanation,
        recommended_actions:
          getRecommendedActions(source)
        }
      });
    }
  }

  return findings;
}

export function detectSensitiveInformation(
  text: string,
  contentId: string,
  source: FindingSource = "ocr"
): PrivacyFinding[] {

  return detectSensitiveMatches(
    text,
    contentId,
    source
  ).map(match => match.finding);

}
