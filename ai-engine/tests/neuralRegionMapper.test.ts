import {
  describe,
  expect,
  it
} from "vitest";

import {
  mapNeuralRegions
} from "../src/neuralRegionMapper";

import type {
  SpatialTextRegion
} from "../src/spatialText";

const contentId = "neural-test-content";

function createRegion(
  text: string,
  confidence = 0.95
): SpatialTextRegion {

  return {
    text,
    confidence,
    bounding_box: {
      x: 0.1,
      y: 0.2,
      width: 0.4,
      height: 0.1
    }
  };

}

describe("Neural OCR privacy region mapper", () => {

  it("returns no findings for empty input", () => {

    expect(
      mapNeuralRegions([], contentId)
    ).toEqual([]);

  });

  it("ignores empty text", () => {

    expect(
      mapNeuralRegions(
        [createRegion("   ")],
        contentId
      )
    ).toEqual([]);

  });

  it("ignores ordinary non-sensitive text", () => {

    expect(
      mapNeuralRegions(
        [createRegion("Have a wonderful day")],
        contentId
      )
    ).toEqual([]);

  });

  it("detects email addresses", () => {

    const findings = mapNeuralRegions(
      [createRegion("demo@example.com")],
      contentId
    );

    expect(
      findings.some(f => f.category === "email")
    ).toBe(true);

  });

  it("does not expose complete email addresses", () => {

    const findings = mapNeuralRegions(
      [createRegion("demo@example.com")],
      contentId
    );

    expect(JSON.stringify(findings))
      .not.toContain("demo@example.com");

  });

  it("detects Indian mobile numbers", () => {

    const findings = mapNeuralRegions(
      [createRegion("9876543210")],
      contentId
    );

    expect(
      findings.some(f => f.category === "phone_number")
    ).toBe(true);

  });

  it("detects student identity numbers", () => {

    const findings = mapNeuralRegions(
      [createRegion("Student ID: DEMO2026")],
      contentId
    );

    expect(
      findings.some(f => f.category === "student_id")
    ).toBe(true);

  });

  it("detects educational institutions", () => {

    const findings = mapNeuralRegions(
      [createRegion("KENDRIYA VIDYALAYA")],
      contentId
    );

    expect(
      findings.some(f => f.category === "institution")
    ).toBe(true);

  });

  it("detects vehicle registration text", () => {

    const findings = mapNeuralRegions(
      [createRegion("WB 01 AB 1234")],
      contentId
    );

    expect(
      findings.some(f => f.category === "other")
    ).toBe(true);

  });

  it("detects street names", () => {

    const findings = mapNeuralRegions(
      [createRegion("Park Street")],
      contentId
    );

    expect(
      findings.some(f => f.category === "location_clue")
    ).toBe(true);

  });

  it("preserves the content identifier", () => {

    const findings = mapNeuralRegions(
      [createRegion("demo@example.com")],
      contentId
    );

    expect(findings[0]?.content_id)
      .toBe(contentId);

  });

  it("uses the OCR finding source", () => {

    const findings = mapNeuralRegions(
      [createRegion("demo@example.com")],
      contentId
    );

    expect(findings[0]?.source).toBe("ocr");

  });

  it("preserves valid normalized bounding boxes", () => {

    const region = createRegion("demo@example.com");

    const findings = mapNeuralRegions(
      [region],
      contentId
    );

    expect(findings[0]?.bounding_box)
      .toEqual(region.bounding_box);

  });

  it("creates independent bounding box objects", () => {

    const region = createRegion("demo@example.com");

    const findings = mapNeuralRegions(
      [region],
      contentId
    );

    expect(findings[0]?.bounding_box)
      .not.toBe(region.bounding_box);

  });

  it("recommends protective actions for valid regions", () => {

    const findings = mapNeuralRegions(
      [createRegion("demo@example.com")],
      contentId
    );

    expect(findings[0]?.recommended_actions)
      .toEqual([
        "mask",
        "blur",
        "review_manually"
      ]);

  });

  it("rejects negative bounding box coordinates", () => {

    const region = createRegion("demo@example.com");

    region.bounding_box.x = -0.1;

    const findings = mapNeuralRegions(
      [region],
      contentId
    );

    expect(findings[0]?.bounding_box).toBeNull();

    expect(findings[0]?.recommended_actions)
      .toEqual(["review_manually"]);

  });

  it("rejects bounding boxes outside the image", () => {

    const region = createRegion("demo@example.com");

    region.bounding_box.width = 2;

    const findings = mapNeuralRegions(
      [region],
      contentId
    );

    expect(findings[0]?.bounding_box).toBeNull();

  });

  it("rejects zero-area bounding boxes", () => {

    const region = createRegion("demo@example.com");

    region.bounding_box.height = 0;

    const findings = mapNeuralRegions(
      [region],
      contentId
    );

    expect(findings[0]?.bounding_box).toBeNull();

  });

  it("rejects non-finite bounding boxes", () => {

    const region = createRegion("demo@example.com");

    region.bounding_box.x = Number.NaN;

    const findings = mapNeuralRegions(
      [region],
      contentId
    );

    expect(findings[0]?.bounding_box).toBeNull();

  });

  it("limits confidence using OCR confidence", () => {

    const findings = mapNeuralRegions(
      [createRegion("demo@example.com", 0.42)],
      contentId
    );

    expect(findings[0]?.confidence).toBe(0.42);

  });

  it("handles invalid OCR confidence", () => {

    const findings = mapNeuralRegions(
      [createRegion("demo@example.com", Number.NaN)],
      contentId
    );

    expect(findings[0]?.confidence).toBe(0);

  });

  it("handles confidence outside the valid range", () => {

    const findings = mapNeuralRegions(
      [createRegion("demo@example.com", 1.5)],
      contentId
    );

    expect(findings[0]?.confidence).toBe(0);

  });

  it("processes multiple independent regions", () => {

    const findings = mapNeuralRegions(
      [
        createRegion("demo@example.com"),
        createRegion("9876543210"),
        createRegion("Student ID: DEMO2026")
      ],
      contentId
    );

    const categories = findings.map(f => f.category);

    expect(categories).toContain("email");
    expect(categories).toContain("phone_number");
    expect(categories).toContain("student_id");

  });

  it("does not mutate input regions", () => {

    const region = createRegion("demo@example.com");

    const original = JSON.stringify(region);

    mapNeuralRegions([region], contentId);

    expect(JSON.stringify(region)).toBe(original);

  });

});
