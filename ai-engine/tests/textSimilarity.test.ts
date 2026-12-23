import { describe, expect, it } from "vitest";

import {
  compactOCRText,
  calculateEditDistance,
  calculateOCRTextSimilarity,
  areSimilarOCRTexts
} from "../src/textSimilarity";

describe("MosaicVision OCR Text Similarity", () => {

  it("normalizes uppercase text", () => {
    expect(compactOCRText("DEMO SCHOOL"))
      .toBe("demoschool");
  });

  it("removes unnecessary spaces", () => {
    expect(compactOCRText("  DEMO   SCHOOL  "))
      .toBe("demoschool");
  });

  it("normalizes Unicode compatibility characters", () => {
    expect(compactOCRText("ＡＢＣ"))
      .toBe("abc");
  });

  it("handles empty text", () => {
    expect(compactOCRText("   ")).toBe("");
  });

  it("calculates zero distance for identical text", () => {
    expect(calculateEditDistance("school", "school"))
      .toBe(0);
  });

  it("calculates character substitution", () => {
    expect(calculateEditDistance("cat", "bat"))
      .toBe(1);
  });

  it("calculates character insertion", () => {
    expect(calculateEditDistance("cat", "cart"))
      .toBe(1);
  });

  it("calculates character deletion", () => {
    expect(calculateEditDistance("cart", "cat"))
      .toBe(1);
  });

  it("calculates distance for empty input", () => {
    expect(calculateEditDistance("", "school"))
      .toBe(6);
  });

  it("handles Unicode code points", () => {
    expect(calculateEditDistance("😀", "😃"))
      .toBe(1);
  });

  it("returns perfect similarity for identical text", () => {
    expect(calculateOCRTextSimilarity(
      "DEMO SCHOOL",
      "DEMO SCHOOL"
    )).toBe(1);
  });

  it("recognizes missing spaces", () => {
    expect(areSimilarOCRTexts(
      "PM SHRI KENDRIYA",
      "PMSHRIKENDRIYA"
    )).toBe(true);
  });

  it("recognizes minor school name OCR errors", () => {
    expect(areSimilarOCRTexts(
      "PM SHRI KENDRIYA VIDYALAYA KANKINARA",
      "PM SHRI KENDRIYA VIDYALAYA KANKARA"
    )).toBe(true);
  });

  it("preserves unrelated school and road names", () => {
    expect(areSimilarOCRTexts(
      "DEMO SCHOOL",
      "DEMO ROAD"
    )).toBe(false);
  });

  it("preserves different student identifiers", () => {
    expect(areSimilarOCRTexts(
      "STUDENT2026",
      "STUDENT2027"
    )).toBe(false);
  });

  it("preserves different phone numbers", () => {
    expect(areSimilarOCRTexts(
      "9876543210",
      "9876543211"
    )).toBe(false);
  });

  it("preserves different vehicle registrations", () => {
    expect(areSimilarOCRTexts(
      "WB12AB1234",
      "WB12AB1235"
    )).toBe(false);
  });

  it("preserves different long numeric identifiers", () => {
    expect(areSimilarOCRTexts(
      "DEMONSTRATIONSTUDENT2026",
      "DEMONSTRATIONSTUDENT2027"
    )).toBe(false);
  });

  it("preserves different email addresses", () => {
    expect(areSimilarOCRTexts(
      "demonstrationusera@example.com",
      "demonstrationuserb@example.com"
    )).toBe(false);
  });

  it("preserves different short words", () => {
    expect(areSimilarOCRTexts(
      "WELCOME",
      "WELCOM"
    )).toBe(false);
  });

  it("rejects substantially different lengths", () => {
    expect(areSimilarOCRTexts(
      "KENDRIYA VIDYALAYA",
      "PM SHRI KENDRIYA VIDYALAYA KANKINARA"
    )).toBe(false);
  });

  it("rejects empty similarity comparisons", () => {
    expect(areSimilarOCRTexts("", ""))
      .toBe(false);
  });

  it("returns zero similarity for empty input", () => {
    expect(calculateOCRTextSimilarity("", "school"))
      .toBe(0);
  });

  it("rejects excessively long fuzzy comparisons", () => {
    expect(areSimilarOCRTexts(
      "a".repeat(600),
      "a".repeat(599) + "b"
    )).toBe(false);
  });

  it("preserves identical numeric text", () => {
    expect(areSimilarOCRTexts(
      "DEMO2026",
      "DEMO2026"
    )).toBe(true);
  });

  it("rejects fuzzy matching non-Latin text", () => {
    expect(areSimilarOCRTexts(
      "\u0915".repeat(20),
      "\u0915".repeat(19) + "\u0916"
    )).toBe(false);
  });

  it("returns zero similarity for unrelated characters", () => {
    expect(calculateOCRTextSimilarity(
      "aaaa",
      "bbbb"
    )).toBe(0);
  });

  it("calculates symmetric similarity", () => {
    expect(calculateOCRTextSimilarity(
      "KENDRIYA",
      "KENDRYA"
    )).toBe(calculateOCRTextSimilarity(
      "KENDRYA",
      "KENDRIYA"
    ));
  });

});
