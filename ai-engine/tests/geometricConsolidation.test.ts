import { describe, expect, it } from "vitest";
import { consolidateOCRFindings, combineOCRFindings, calculateFindingIoU } from "../src/findingDeduplicator";
import type { BoundingBox, PrivacyFinding } from "../src/types";

function finding(box: BoundingBox, overrides: Partial<PrivacyFinding> = {}): PrivacyFinding {
  return {
    finding_id: crypto.randomUUID(),
    content_id: "geometry-test",
    category: "institution",
    display_value: "[Hidden institution name]",
    confidence: 0.75,
    severity: "moderate",
    source: "ocr",
    bounding_box: box,
    explanation: "Institution detected.",
    recommended_actions: ["mask", "review_manually"],
    ...overrides
  };
}

const schoolA = { x: 0.26796875, y: 0.25277777777777777, width: 0.465625, height: 0.054166666666666696 };
const schoolB = { x: 0.2624269151301529, y: 0.24101123354780588, width: 0.47077026126578614, height: 0.07802902305484674 };
const schoolC = { ...schoolB, width: 0.47131872055282475 };

const addressA = { x: 0.3894209298837726, y: 0.41998480053200393, width: 0.2211683445476404, height: 0.05993987451131477 };
const addressB = { x: 0.38406033943382134, y: 0.416120615361545, width: 0.2291004829096247, height: 0.07151231147317694 };
const addressC = { x: 0.3894258888770444, y: 0.420013564155575, width: 0.22115833119366507, height: 0.05989221572014236 };
const addressD = { x: 0.3843225796744852, y: 0.4172688241311206, width: 0.22858112768260413, height: 0.06991344496806112 };

function address(box: BoundingBox): PrivacyFinding {
  return finding(box, {
    category: "address",
    display_value: "[Hidden address information]",
    severity: "high",
    confidence: 0.8,
    explanation: "Building identifier detected."
  });
}

describe("Containment-aware geometric consolidation", () => {

  it("merges the frame 4 institution pair", () => {
    expect(consolidateOCRFindings([finding(schoolA), finding(schoolB)])).toHaveLength(1);
  });

  it("merges the frame 5 institution pair", () => {
    expect(consolidateOCRFindings([finding(schoolA), finding(schoolC)])).toHaveLength(1);
  });

  it("merges the frame 6 institution pair", () => {
    expect(consolidateOCRFindings([finding(schoolA), finding(schoolC)])).toHaveLength(1);
  });

  it("merges the frame 4 address pair", () => {
    expect(consolidateOCRFindings([address(addressA), address(addressB)])).toHaveLength(1);
  });

  it("merges the frame 5 address pair", () => {
    expect(consolidateOCRFindings([address(addressC), address(addressD)])).toHaveLength(1);
  });

  it("merges the frame 6 address pair", () => {
    expect(consolidateOCRFindings([address(addressC), address(addressD)])).toHaveLength(1);
  });

  it("supports containment below the original IoU threshold", () => {
    expect(calculateFindingIoU(schoolA, schoolB)).toBeLessThan(0.75);
    expect(consolidateOCRFindings([finding(schoolA), finding(schoolB)])).toHaveLength(1);
  });

  it("supports reversed observation order", () => {
    expect(consolidateOCRFindings([finding(schoolB), finding(schoolA)])).toHaveLength(1);
  });

  it("supports cross-engine containment matching", () => {
    expect(combineOCRFindings([finding(schoolA)], [finding(schoolB)])).toHaveLength(1);
  });

  it("rejects a much smaller nested region", () => {
    const a = { x: 0.1, y: 0.1, width: 0.4, height: 0.2 };
    const b = { x: 0.2, y: 0.15, width: 0.1, height: 0.05 };
    expect(consolidateOCRFindings([finding(a), finding(b)])).toHaveLength(2);
  });

  it("rejects insufficient width similarity", () => {
    const a = { x: 0.1, y: 0.1, width: 0.4, height: 0.1 };
    const b = { x: 0.1, y: 0.1, width: 0.28, height: 0.1 };
    expect(consolidateOCRFindings([finding(a), finding(b)])).toHaveLength(2);
  });

  it("rejects insufficient height similarity", () => {
    const a = { x: 0.1, y: 0.1, width: 0.4, height: 0.2 };
    const b = { x: 0.1, y: 0.1, width: 0.4, height: 0.1 };
    expect(consolidateOCRFindings([finding(a), finding(b)])).toHaveLength(2);
  });

  it("rejects partial overlap without sufficient containment", () => {
    const a = { x: 0.1, y: 0.1, width: 0.4, height: 0.1 };
    const b = { x: 0.18, y: 0.1, width: 0.4, height: 0.1 };
    expect(consolidateOCRFindings([finding(a), finding(b)])).toHaveLength(2);
  });

  it("preserves different categories in overlapping regions", () => {
    expect(consolidateOCRFindings([finding(schoolA), address(schoolB)])).toHaveLength(2);
  });

  it("preserves different masked values across engines", () => {
    const a = finding(schoolA);
    const b = finding(schoolB, { display_value: "[Different value]" });
    expect(combineOCRFindings([a], [b])).toHaveLength(2);
  });

  it("preserves maximum confidence and original identifier", () => {
    const a = finding(schoolA);
    const b = finding(schoolB, { confidence: 0.99 });
    const result = consolidateOCRFindings([a, b]);
    expect(result).toHaveLength(1);
    expect(result[0]?.confidence).toBe(0.99);
    expect(result[0]?.finding_id).toBe(a.finding_id);
  });

  it("preserves protection actions and complete spatial coverage", () => {
    const a = finding(schoolA);
    const b = finding(schoolB, { recommended_actions: ["blur"] });
    const result = consolidateOCRFindings([a, b]);
    expect(result).toHaveLength(1);
    expect(result[0]?.recommended_actions).toEqual(["mask", "review_manually", "blur"]);
    expect(result[0]?.bounding_box?.x).toBeCloseTo(Math.min(schoolA.x, schoolB.x));
    expect(result[0]?.bounding_box?.height).toBeCloseTo(schoolB.height);
  });

  it("does not merge separate content identifiers", () => {
    const a = finding(schoolA);
    const b = finding(schoolB, { content_id: "different-content" });
    expect(consolidateOCRFindings([a, b])).toHaveLength(2);
  });

});
