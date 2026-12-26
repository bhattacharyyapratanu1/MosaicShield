import { describe, expect, it } from "vitest";
import { consolidateOCRFindings } from "../src/findingDeduplicator";
import type { PrivacyFinding } from "../src/types";

function finding(overrides: Partial<PrivacyFinding> = {}): PrivacyFinding {
  return {
    finding_id: crypto.randomUUID(),
    content_id: "demo-content",
    category: "student_id",
    display_value: "[Hidden student ID]",
    confidence: 0.85,
    severity: "high",
    source: "ocr",
    bounding_box: { x: 0.1, y: 0.2, width: 0.4, height: 0.1 },
    explanation: "Student identification detected.",
    recommended_actions: ["mask", "review_manually"],
    ...overrides
  };
}

describe("Intelligent OCR consolidation", () => {

  it("handles empty inputs", () => {
    expect(consolidateOCRFindings([])).toEqual([]);
  });

  it("preserves a single finding", () => {
    const original = finding();
    expect(consolidateOCRFindings([original])).toEqual([original]);
  });

  it("merges four identical OCR observations", () => {
    expect(consolidateOCRFindings([finding(), finding(), finding(), finding()])).toHaveLength(1);
  });

  it("merges ten identical OCR observations", () => {
    expect(consolidateOCRFindings(Array.from({ length: 10 }, () => finding()))).toHaveLength(1);
  });

  it("preserves the first finding identifier", () => {
    const original = finding();
    const result = consolidateOCRFindings([original, finding({ confidence: 0.99 })]);
    expect(result[0]?.finding_id).toBe(original.finding_id);
  });

  it("preserves the highest confidence", () => {
    const result = consolidateOCRFindings([finding({ confidence: 0.6 }), finding({ confidence: 0.99 })]);
    expect(result[0]?.confidence).toBe(0.99);
  });

  it("preserves combined protection actions", () => {
    const result = consolidateOCRFindings([finding(), finding({ recommended_actions: ["blur"] })]);
    expect(result[0]?.recommended_actions).toEqual(["mask", "review_manually", "blur"]);
  });

  it("preserves separate spatial regions", () => {
    expect(consolidateOCRFindings([finding(), finding({ bounding_box: { x: 0.6, y: 0.7, width: 0.2, height: 0.1 } })])).toHaveLength(2);
  });

  it("preserves different categories", () => {
    expect(consolidateOCRFindings([finding(), finding({ category: "email" })])).toHaveLength(2);
  });

  it("preserves different content identifiers", () => {
    expect(consolidateOCRFindings([finding(), finding({ content_id: "another-image" })])).toHaveLength(2);
  });

  it("preserves different display values", () => {
    expect(consolidateOCRFindings([finding(), finding({ display_value: "[Different value]" })])).toHaveLength(2);
  });

  it("preserves different explanations", () => {
    expect(consolidateOCRFindings([finding(), finding({ explanation: "Another rule" })])).toHaveLength(2);
  });

  it("preserves different severity levels", () => {
    expect(consolidateOCRFindings([finding(), finding({ severity: "critical" })])).toHaveLength(2);
  });

  it("preserves caption findings", () => {
    expect(consolidateOCRFindings([finding(), finding({ source: "caption" })])).toHaveLength(2);
  });

  it("preserves metadata findings", () => {
    expect(consolidateOCRFindings([finding(), finding({ source: "metadata" })])).toHaveLength(2);
  });

  it("preserves computer vision findings", () => {
    const a = finding({ source: "computer_vision" });
    const b = finding({ source: "computer_vision" });
    expect(consolidateOCRFindings([a, b])).toHaveLength(2);
  });

  it("preserves findings without bounding boxes", () => {
    expect(consolidateOCRFindings([finding({ bounding_box: null }), finding({ bounding_box: null })])).toHaveLength(2);
  });

  it("preserves invalid bounding boxes without merging", () => {
    const invalid = finding({ bounding_box: { x: -1, y: 0.2, width: 0.4, height: 0.1 } });
    expect(consolidateOCRFindings([invalid, finding()])).toHaveLength(2);
  });

  it("preserves combined spatial coverage", () => {
    const result = consolidateOCRFindings([finding(), finding({ bounding_box: { x: 0.12, y: 0.2, width: 0.4, height: 0.1 } })]);
    expect(result).toHaveLength(1);
    expect(result[0]?.bounding_box?.x).toBeCloseTo(0.1);
    expect(result[0]?.bounding_box?.width).toBeCloseTo(0.42);
  });

  it("prevents chained spatial merging", () => {
    const a = finding({ bounding_box: { x: 0.1, y: 0.2, width: 0.4, height: 0.1 } });
    const b = finding({ bounding_box: { x: 0.15, y: 0.2, width: 0.4, height: 0.1 } });
    const c = finding({ bounding_box: { x: 0.2, y: 0.2, width: 0.4, height: 0.1 } });
    expect(consolidateOCRFindings([a, b, c])).toHaveLength(2);
  });

  it("does not mutate original findings", () => {
    const input = [finding(), finding()];
    const before = JSON.stringify(input);
    consolidateOCRFindings(input);
    expect(JSON.stringify(input)).toBe(before);
  });

  it("creates independent output objects", () => {
    const original = finding();
    const result = consolidateOCRFindings([original]);
    expect(result[0]).not.toBe(original);
    expect(result[0]?.bounding_box).not.toBe(original.bounding_box);
    expect(result[0]?.recommended_actions).not.toBe(original.recommended_actions);
  });

});
