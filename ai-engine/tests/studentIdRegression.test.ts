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

describe("Student ID natural language detection", () => {

  it("detects student IDs in natural sentences", () => {
    expect(studentFindings(
      "My student ID is DEMO2026."
    )).toHaveLength(1);
  });

  it("detects natural language roll numbers", () => {
    expect(studentFindings(
      "My roll number is 20260123."
    )).toHaveLength(1);
  });

  it("detects natural language registration numbers", () => {
    expect(studentFindings(
      "My registration number is REG2026."
    )).toHaveLength(1);
  });

  it("supports uppercase natural language", () => {
    expect(studentFindings(
      "STUDENT ID IS DEMO2026"
    )).toHaveLength(1);
  });

  it("ignores ordinary descriptions", () => {
    expect(studentFindings(
      "My student ID is required."
    )).toHaveLength(0);
  });

  it("ignores identity card headings", () => {
    expect(studentFindings(
      "STUDENT IDENTITY CARD 2026"
    )).toHaveLength(0);
  });

  it("prevents matching across separate lines", () => {
    expect(studentFindings(
      "Student ID is\nDEMO2026"
    )).toHaveLength(0);
  });

  it("detects an ID inside a social media caption", () => {
    expect(studentFindings(
      "Contact me at demo@example.com. My student ID is DEMO2026."
    )).toHaveLength(1);
  });

});
