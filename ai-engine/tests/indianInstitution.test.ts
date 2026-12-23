import { describe, it, expect } from "vitest";

import {
  detectSensitiveSurroundings
} from "../src/surroundingsDetector";

function institutions(text: string) {
  return detectSensitiveSurroundings(
    text,
    "institution-test"
  ).filter(f => f.category === "institution");
}

describe("MosaicVision Indian Institution Recognition", () => {

  it.each([
    "Kendriya Vidyalaya",
    "PM SHRI KENDRIYA VIDYALAYA",
    "Jawahar Navodaya Vidyalaya",
    "Ramakrishna Vidyalayam",
    "Demo Vidyapeeth",
    "Demo Mahavidyalaya",
    "Demo Madrasa",
    "Demo Madrasah",
    "Demo Pathshala",
    "Demo Vidyalay"
  ])("detects %s", (text) => {

    expect(institutions(text))
      .toHaveLength(1);

  });

  it.each([
    "my vidyalaya",
    "our pathshala",
    "the madrasa",
    "local vidyalaya"
  ])("ignores generic reference: %s", (text) => {

    expect(institutions(text))
      .toHaveLength(0);

  });

  it("preserves existing school detection", () => {

    expect(institutions("Demo Public School"))
      .toHaveLength(1);

  });

  it("hides the detected institution name", () => {

    const result = institutions(
      "Kendriya Vidyalaya"
    );

    expect(result).toHaveLength(1);

    expect(JSON.stringify(result))
      .not.toContain("Kendriya Vidyalaya");

  });

});
