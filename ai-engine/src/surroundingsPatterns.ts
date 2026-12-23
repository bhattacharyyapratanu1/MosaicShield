// MosaicShield - MosaicVision
// Sensitive surroundings recognition patterns

import type { SensitivePattern } from "./patterns";

export const SURROUNDINGS_PATTERNS: SensitivePattern[] = [
  {
    category: "other",
    pattern: /\b(?:AN|AP|AR|AS|BR|CG|CH|DD|DL|DN|GA|GJ|HP|HR|JH|JK|KA|KL|LA|LD|MH|ML|MN|MP|MZ|NL|OD|OR|PB|PY|RJ|SK|TN|TR|TS|TG|UK|UA|UP|WB)[ \t-]?\d{1,2}[ \t-]?[A-Z]{1,3}[ \t-]?\d{4}\b/gi,
    confidence: 0.85,
    explanation:
      "A possible Indian vehicle registration number may expose a vehicle identifier."
  },
  {
    category: "other",
    pattern: /\b\d{2}[ \t-]?BH[ \t-]?\d{4}[ \t-]?[A-Z]{1,2}\b/gi,
    confidence: 0.85,
    explanation:
      "A possible Bharat Series vehicle registration may expose a vehicle identifier."
  },
  {
    category: "institution",
    pattern: /\b(?:[A-Z][A-Z.'-]*[ \t]+){1,5}(?:School|College|University|Institute|Academy|Vidyalaya|Vidyalay|Vidyalayam|Vidyapeeth|Mahavidyalaya|Madrasa|Madrasah|Pathshala)\b/gim,
    confidence: 0.75,
    explanation:
      "A possible educational institution name may reveal academic affiliation or location."
  },
  {
    category: "location_clue",
    pattern: /\b(?:[A-Z][A-Z.'-]*[ \t]+){1,4}(?:Road|Street|Lane|Avenue|Marg|Sarani)\b/gim,
    confidence: 0.70,
    explanation:
      "A possible street name may reveal geographical information."
  },
  {
    category: "address",
    pattern: /\b(?:house|flat|plot|building|apartment)[ \t]+(?:no\.?|number|#)[ \t]*[:#-]?[ \t]*\d{1,5}[A-Z]?(?:[/-]\d{1,4}[A-Z]?)?\b/gi,
    confidence: 0.80,
    explanation:
      "A possible residential or building identifier may expose private address information."
  },
  {
    category: "location_clue",
    pattern: /\b(?:PIN(?:[ \t]*code)?|postal[ \t]*code)[ \t]*[:#-]?[ \t]*[1-9]\d{5}\b/gi,
    confidence: 0.80,
    explanation:
      "A possible Indian postal PIN code may narrow down a geographical area."
  },
  {
    category: "institution",
    pattern: /\b(?:[A-Z][A-Z0-9&.'-]*[ \t]+){1,6}(?:Pvt\.?[ \t]+Ltd\.?|Private[ \t]+Limited|LLP)\b/gi,
    confidence: 0.75,
    explanation:
      "A possible organization name may reveal workplace or location information."
  }
];
