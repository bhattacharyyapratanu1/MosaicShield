import { describe, it, expect } from "vitest";
import { detectSensitiveInformation } from "../src/detector";

describe("MosaicVision Detection Engine", () => {

  it("detects an email address", () => {
    const results = detectSensitiveInformation(
      "Contact student@example.com", "test-001"
    );
    expect(results).toHaveLength(1);
    expect(results[0]?.category).toBe("email");
  });

  it("detects a possible Indian mobile number", () => {
    const results = detectSensitiveInformation(
      "Phone: +91 99999 00000", "test-002"
    );
    expect(results.some(
      item => item.category === "phone_number"
    )).toBe(true);
  });

  it("detects a possible PAN number", () => {
    const results = detectSensitiveInformation(
      "PAN: ABCDE0000F", "test-003"
    );
    expect(results.some(
      item => item.category === "identity_document"
    )).toBe(true);
  });

  it("detects a student ID", () => {
    const results = detectSensitiveInformation(
      "Student ID: DEMO2026", "test-004"
    );
    expect(results.some(
      item => item.category === "student_id"
    )).toBe(true);
  });

  it("detects a possible Aadhaar pattern", () => {
    const results = detectSensitiveInformation(
      "ID: 2345 0000 0000", "test-005"
    );
    expect(results.some(
      item => item.category === "identity_document"
    )).toBe(true);
  });

  it("detects multiple sensitive items", () => {
    const results = detectSensitiveInformation(
      "Student ID: DEMO2026 Email: student@example.com",
      "test-006"
    );
    expect(results).toHaveLength(2);
  });

  it("does not expose the original sensitive value", () => {
    const results = detectSensitiveInformation(
      "student@example.com", "test-007"
    );
    expect(results[0]?.display_value)
      .toBe("[Hidden email address]");
    expect(JSON.stringify(results))
      .not.toContain("student@example.com");
  });

  it("returns no findings for ordinary text", () => {
    const results = detectSensitiveInformation(
      "Enjoying a beautiful day with friends.", "test-008"
    );
    expect(results).toHaveLength(0);
  });

  it("handles empty input safely", () => {
    const results = detectSensitiveInformation(
      "", "test-009"
    );
    expect(results).toHaveLength(0);
  });

  it("recommends rewriting sensitive captions", () => {
    const results = detectSensitiveInformation(
      "Contact student@example.com", "test-010", "caption"
    );
    expect(results[0]?.recommended_actions)
      .toContain("rewrite_caption");
  });

  it("generates unique finding identifiers", () => {
    const results = detectSensitiveInformation(
      "first@example.com second@example.com", "test-011"
    );
    expect(results).toHaveLength(2);
    expect(results[0]?.finding_id)
      .not.toBe(results[1]?.finding_id);
  });

  it("preserves the original content identifier", () => {
    const results = detectSensitiveInformation(
      "student@example.com", "photo-001"
    );
    expect(results[0]?.content_id).toBe("photo-001");
  });

});
