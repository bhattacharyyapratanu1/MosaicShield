import { describe, it, expect } from "vitest";
import sharp from "sharp";
import { extractImageText } from "../src/ocr";
import { detectSensitiveInformation } from "../src/detector";

describe("MosaicVision OCR Engine", () => {

  it("extracts and detects sensitive text from an image", async () => {

    const svg = `
      <svg width="1000" height="350"
           xmlns="http://www.w3.org/2000/svg">

        <rect width="1000" height="350" fill="white"/>

        <text x="50" y="80"
              font-size="42" font-family="Arial"
              fill="black">
          DEMO STUDENT CARD
        </text>

        <text x="50" y="170"
              font-size="38" font-family="Arial"
              fill="black">
          Student ID: DEMO2026
        </text>

        <text x="50" y="260"
              font-size="38" font-family="Arial"
              fill="black">
          Email: student@example.com
        </text>

      </svg>
    `;

    const image = await sharp(
      Buffer.from(svg)
    ).png().toBuffer();

    const result = await extractImageText(image);

    expect(result.text).toContain("Student ID");
    expect(result.text).toContain("student@example.com");

    expect(result.confidence).toBeGreaterThan(0);
    expect(result.confidence).toBeLessThanOrEqual(1);

    const exactIdRecognized =
      result.text.includes("DEMO2026");

    console.info(
      "Exact student ID recognition:",
      exactIdRecognized
    );

    const findings = detectSensitiveInformation(
      result.text,
      "demo-image-001"
    );

    expect(findings.some(
      item => item.category === "student_id"
    )).toBe(true);

    expect(findings.some(
      item => item.category === "email"
    )).toBe(true);

    expect(JSON.stringify(findings))
      .not.toContain("student@example.com");

  }, 120000);

});
