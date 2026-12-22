import type { SensitiveCategory } from "./types";

// MosaicShield - MosaicVision
// Sensitive information detection patterns

export interface SensitivePattern {
  category: SensitiveCategory;
  pattern: RegExp;
  confidence: number;
  explanation: string;
}

export const SENSITIVE_PATTERNS: SensitivePattern[] = [
  {
    category: "email",
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    confidence: 0.95,
    explanation: "An email address may expose personal contact information."
  },
  {
    category: "phone_number",
    pattern: /(?<!\d)(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g,
    confidence: 0.85,
    explanation: "A possible Indian mobile number may expose private contact details."
  },
  {
    category: "identity_document",
    pattern: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/gi,
    confidence: 0.85,
    explanation: "A possible PAN number may expose sensitive identity information."
  },
  {
    category: "student_id",
    pattern: /\b(?:student[ \t]*id\b|roll[ \t]*(?:number\b|no\b\.?)|registration[ \t]*(?:number\b|no\b\.?))[ \t]*(?:is\b[ \t]+)?[:#-]?[ \t]*(?=[A-Z0-9/-]*\d)[A-Z0-9][A-Z0-9/-]{3,}\b/gi,
    confidence: 0.80,
    explanation: "A student identifier may reveal academic identity."
  },
  {
    category: "identity_document",
    pattern: /\b[2-9]\d{3}\s\d{4}\s\d{4}\b/g,
    confidence: 0.65,
    explanation: "A possible Aadhaar number requires manual privacy review."
  }
];
