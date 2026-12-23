// MosaicShield - Unified surroundings integration tests

import {
  describe,
  it,
  expect,
  vi,
  beforeEach
} from "vitest";

import { analyzeImage } from "../src/analyzer";
import { extractImageText } from "../src/ocr";
import { mapSurroundingsRegions } from "../src/regionMapper";
import { detectSensitiveSurroundings } from "../src/surroundingsDetector";

import type { OCRResult } from "../src/types";

vi.mock("../src/ocr", () => ({
  extractImageText: vi.fn()
}));

vi.mock("../src/metadata", () => ({
  extractImageMetadata: vi.fn(async () => ({
    status: "success",
    has_gps: true
  }))
}));

vi.mock("../src/regionMapper", async (importOriginal) => {

  const actual =
    await importOriginal<typeof import("../src/regionMapper")>();

  return {
    ...actual,
    mapSurroundingsRegions: vi.fn(
      actual.mapSurroundingsRegions
    )
  };

});

vi.mock("../src/surroundingsDetector", async (importOriginal) => {

  const actual =
    await importOriginal<typeof import("../src/surroundingsDetector")>();

  return {
    ...actual,
    detectSensitiveSurroundings: vi.fn(
      actual.detectSensitiveSurroundings
    )
  };

});

const mockOCR = vi.mocked(extractImageText);

const mockMapper = vi.mocked(
  mapSurroundingsRegions
);

const mockDetector = vi.mocked(
  detectSensitiveSurroundings
);

const input = {
  content_id: "surroundings-integration-001",
  image: new Blob(["synthetic image"]),
  dimensions: {
    width: 1000,
    height: 800
  }
};

const lines = [
  "Demo Public School",
  "Demo Park Road",
  "WB00AB1234",
  "House No. 42",
  "demo@example.com"
];

const sampleOCR: OCRResult = {
  text: lines.join("\n"),
  confidence: 0.95,
  words: lines.flatMap((line, row) =>
    line.split(" ").map((text, column) => ({
      text,
      confidence: 0.95,
      bounding_box: {
        x: 0.05 + column * 0.25,
        y: 0.05 + row * 0.15,
        width: 0.20,
        height: 0.05
      }
    }))
  )
};

describe("MosaicVision Surroundings Integration", () => {

  beforeEach(() => {
    vi.clearAllMocks();
    mockOCR.mockResolvedValue(sampleOCR);
  });

  it("includes institution findings", async () => {

    const result = await analyzeImage(input);

    expect(result.findings.some(
      f => f.category === "institution"
    )).toBe(true);

  });

  it("includes street location clues", async () => {

    const result = await analyzeImage(input);

    expect(result.findings.some(
      f => f.category === "location_clue"
    )).toBe(true);

  });

  it("includes vehicle registration findings", async () => {

    const result = await analyzeImage(input);

    expect(result.findings.some(
      f =>
        f.category === "other" &&
        f.display_value === "[Hidden vehicle registration]"
    )).toBe(true);

  });

  it("includes residential address findings", async () => {

    const result = await analyzeImage(input);

    expect(result.findings.some(
      f => f.category === "address"
    )).toBe(true);

  });

  it("preserves personal information findings", async () => {

    const result = await analyzeImage(input);

    expect(result.findings.some(
      f => f.category === "email"
    )).toBe(true);

  });

  it("preserves GPS metadata findings", async () => {

    const result = await analyzeImage(input);

    expect(result.findings.some(
      f => f.category === "gps_metadata"
    )).toBe(true);

  });

  it("provides surroundings bounding boxes", async () => {

    const result = await analyzeImage(input);

    const surroundings = result.findings.filter(
      f => [
        "institution",
        "location_clue",
        "address",
        "other"
      ].includes(f.category)
    );

    expect(surroundings).toHaveLength(4);

    for (const finding of surroundings) {

      expect(finding.bounding_box).not.toBeNull();

      expect(finding.recommended_actions)
        .toContain("mask");

    }

  });

  it("detects surroundings in captions", async () => {

    const result = await analyzeImage({
      ...input,
      caption: "Demo Technical University"
    });

    const finding = result.findings.find(
      f =>
        f.category === "institution" &&
        f.source === "caption"
    );

    expect(finding).toBeDefined();
    expect(finding!.bounding_box).toBeNull();

    expect(finding!.recommended_actions)
      .toContain("rewrite_caption");

  });

  it("does not run OCR twice", async () => {

    await analyzeImage(input);

    expect(mockOCR).toHaveBeenCalledTimes(1);

  });

  it("ignores generic surroundings captions", async () => {

    const result = await analyzeImage({
      ...input,
      caption: "going to school"
    });

    expect(result.findings.filter(
      f => f.source === "caption"
    )).toHaveLength(0);

  });

  it("does not expose raw sensitive values", async () => {

    const result = await analyzeImage(input);
    const output = JSON.stringify(result);

    for (const line of lines) {
      expect(output).not.toContain(line);
    }

  });

  it("preserves content identifiers", async () => {

    const result = await analyzeImage(input);

    expect(result.findings.length)
      .toBeGreaterThan(0);

    for (const finding of result.findings) {

      expect(finding.content_id)
        .toBe(input.content_id);

    }

  });

  it("assigns unique finding identifiers", async () => {

    const result = await analyzeImage(input);

    const ids = result.findings.map(
      f => f.finding_id
    );

    expect(new Set(ids).size).toBe(ids.length);

  });

  it("reports successful unified analysis", async () => {

    const result = await analyzeImage(input);

    expect(result.status).toBe("success");
    expect(result.warnings).toEqual([]);

  });

  it("preserves personal findings when surroundings mapping fails", async () => {

    mockMapper.mockImplementationOnce(() => {
      throw new Error("Synthetic mapping failure");
    });

    const result = await analyzeImage(input);

    expect(result.status).toBe("partial");

    expect(result.warnings).toContain(
      "Image surroundings analysis could not be completed."
    );

    expect(result.findings.some(
      f => f.category === "email"
    )).toBe(true);

  });

  it("preserves caption findings when surroundings analysis fails", async () => {

    mockOCR.mockResolvedValueOnce({
      text: "",
      confidence: 0.95,
      words: []
    });

    mockDetector.mockImplementationOnce(() => {
      throw new Error("Synthetic caption failure");
    });

    const result = await analyzeImage({
      ...input,
      caption: "Contact demo@example.com"
    });

    expect(result.status).toBe("partial");

    expect(result.warnings).toContain(
      "Caption surroundings analysis could not be completed."
    );

    expect(result.findings.some(
      f =>
        f.category === "email" &&
        f.source === "caption"
    )).toBe(true);

  });

  it("preserves caption surroundings when OCR fails", async () => {

    mockOCR.mockRejectedValueOnce(
      new Error("Synthetic OCR failure")
    );

    const result = await analyzeImage({
      ...input,
      caption: "Demo Technical University"
    });

    expect(result.status).toBe("partial");

    expect(result.findings.some(
      f =>
        f.category === "institution" &&
        f.source === "caption"
    )).toBe(true);

  });

  it("handles images without sensitive surroundings", async () => {

    mockOCR.mockResolvedValueOnce({
      text: "Having a wonderful day",
      confidence: 0.95,
      words: []
    });

    const result = await analyzeImage(input);

    expect(result.status).toBe("success");

    expect(result.findings.filter(
      f => f.source === "ocr"
    )).toHaveLength(0);

  });

});
