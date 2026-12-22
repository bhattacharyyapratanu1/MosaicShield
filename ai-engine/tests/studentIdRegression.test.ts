import { describe, it, expect } from "vitest";
import { detectSensitiveInformation } from "../src/detector";

function studentFindings(text: string) {
  return detectSensitiveInformation(
    text,
    "test-content"
  ).filter(finding => finding.category === "student_id");
}

describe("Student ID false positive prevention", () => {
  it("ignores student identity card headings", () => {
    expect(studentFindings("STUDENT IDENTITY CARD")).toHaveLength(0);
  });

  it("ignores ordinary student ID descriptions", () => {
    expect(studentFindings("Student ID required")).toHaveLength(0);
  });

  it("detects valid student identifiers", () => {
    expect(studentFindings("Student ID: DEMO2026")).toHaveLength(1);
  });

  it("detects numerical roll numbers", () => {
    expect(studentFindings("Roll No. 123456")).toHaveLength(1);
  });

  it("detects registration numbers", () => {
    expect(studentFindings("Registration Number: REG2026001")).toHaveLength(1);
  });

  it("detects identifiers containing separators", () => {
    expect(studentFindings("Student ID: EE/2026-001")).toHaveLength(1);
  });

  it("does not match identifiers across separate lines", () => {
    expect(studentFindings("Student ID\n2026")).toHaveLength(0);
  });

  it("detects the real ID without matching the heading", () => {
    const text = "STUDENT IDENTITY CARD\nStudent ID: DEMO2026";
    expect(studentFindings(text)).toHaveLength(1);
  });
});
