// MosaicShield - Analysis resilience tests

import {
  describe,
  it,
  expect,
  vi,
  beforeEach
} from "vitest";

import { analyzeImage } from "../src/analyzer";

import { extractImageText } from "../src/ocr";

import {
  extractImageMetadata
} from "../src/metadata";

vi.mock("../src/ocr", () => ({
  extractImageText: vi.fn()
}));

vi.mock("../src/metadata", () => ({
  extractImageMetadata: vi.fn()
}));

describe("MosaicVision Failure Handling", () => {

  const input = {
    content_id: "resilience-demo",
    image: Buffer.from("synthetic-test-data"),
    dimensions: {
      width: 100,
      height: 100
    }
  };

  beforeEach(() => {

    vi.resetAllMocks();

    vi.mocked(extractImageText)
      .mockResolvedValue({
        text: "",
        confidence: 0,
        words: []
      });

    vi.mocked(extractImageMetadata)
      .mockResolvedValue({
        latitude: null,
        longitude: null,
        captured_at: null,
        camera_make: null,
        camera_model: null,
        has_gps: false,
        status: "unavailable"
      });

  });

  it("returns partial results when OCR fails", async () => {

    vi.mocked(extractImageText)
      .mockRejectedValue(
        new Error("Synthetic OCR failure")
      );

    const result = await analyzeImage(input);

    expect(result.status).toBe("partial");
    expect(result.warnings.length)
      .toBeGreaterThan(0);

  });

  it("returns partial results when metadata fails", async () => {

    vi.mocked(extractImageMetadata)
      .mockRejectedValue(
        new Error("Synthetic metadata failure")
      );

    const result = await analyzeImage(input);

    expect(result.status).toBe("partial");

    expect(result.warnings.length)
      .toBeGreaterThan(0);

  });

  it("returns error when both image stages fail", async () => {

    vi.mocked(extractImageText)
      .mockRejectedValue(
        new Error("OCR failed")
      );

    vi.mocked(extractImageMetadata)
      .mockRejectedValue(
        new Error("Metadata failed")
      );

    const result = await analyzeImage(input);

    expect(result.status).toBe("error");
    expect(result.findings).toHaveLength(0);
    expect(result.warnings).toHaveLength(2);

  });

  it("continues caption analysis after image failures", async () => {

    vi.mocked(extractImageText)
      .mockRejectedValue(
        new Error("OCR failed")
      );

    vi.mocked(extractImageMetadata)
      .mockRejectedValue(
        new Error("Metadata failed")
      );

    const result = await analyzeImage({
      ...input,
      caption: "Contact student@example.com"
    });

    expect(result.status).toBe("partial");

    expect(result.findings.some(
      item =>
        item.category === "email" &&
        item.source === "caption"
    )).toBe(true);

  });

  it("handles missing metadata without inventing GPS", async () => {

    const result = await analyzeImage(input);

    expect(result.status).toBe("success");

    expect(result.findings.some(
      item => item.category === "gps_metadata"
    )).toBe(false);

  });

  it("does not expose internal error details", async () => {

    vi.mocked(extractImageText)
      .mockRejectedValue(
        new Error("PRIVATE_INTERNAL_ERROR")
      );

    const result = await analyzeImage(input);

    expect(JSON.stringify(result))
      .not.toContain("PRIVATE_INTERNAL_ERROR");

  });

  it("handles ordinary content without false findings", async () => {

    vi.mocked(extractImageText)
      .mockResolvedValue({
        text: "Beautiful sunny day",
        confidence: 0.95,
        words: []
      });

    const result = await analyzeImage({
      ...input,
      caption: "Enjoying the sunshine"
    });

    expect(result.status).toBe("success");
    expect(result.findings).toHaveLength(0);

  });

});
