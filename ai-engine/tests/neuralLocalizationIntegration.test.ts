import {
  describe,
  expect,
  it
} from "vitest";

import {
  mapNeuralRegions
} from "../src/neuralRegionMapper";

import {
  detectSensitiveMatches,
  detectSensitiveInformation
} from "../src/detector";

import {
  detectSurroundingsMatches,
  detectSensitiveSurroundings
} from "../src/surroundingsDetector";

import type {
  SpatialTextRegion,
  SpatialTextComponent
} from "../src/spatialText";

function component(
  text: string,
  x: number,
  width: number
): SpatialTextComponent {

  return {
    text,
    confidence: 0.95,
    bounding_box: {
      x,
      y: 0.2,
      width,
      height: 0.1
    }
  };

}

function createRegion(
  components: SpatialTextComponent[]
): SpatialTextRegion {

  return {
    text: components.map(
      item => item.text
    ).join(" "),

    confidence: 0.95,

    bounding_box: {
      x: 0.05,
      y: 0.1,
      width: 0.9,
      height: 0.4
    },

    components
  };

}

function emailRegion(): SpatialTextRegion {

  return createRegion([
    component("CONTACT", 0.1, 0.15),
    component("demo@example.com", 0.3, 0.35),
    component("TODAY", 0.7, 0.2)
  ]);

}

describe("Neural localization integration", () => {

  it("localizes an email without unrelated text", () => {

    const findings = mapNeuralRegions(
      [emailRegion()],
      "demo"
    );

    expect(findings).toHaveLength(1);

    expect(findings[0]?.category)
      .toBe("email");

    expect(findings[0]?.bounding_box?.x)
      .toBeCloseTo(0.3);

    expect(findings[0]?.bounding_box?.width)
      .toBeCloseTo(0.35);

  });

  it("localizes a multi-component student identifier", () => {

    const region = createRegion([
      component("Student ID:", 0.1, 0.2),
      component("DEMO2026", 0.35, 0.25),
      component("WELCOME", 0.7, 0.2)
    ]);

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    const finding = findings.find(
      item => item.category === "student_id"
    );

    expect(finding).toBeDefined();

    expect(finding?.bounding_box?.x)
      .toBeCloseTo(0.1);

    expect(finding?.bounding_box?.width)
      .toBeCloseTo(0.5);

  });

  it("localizes an institution name", () => {

    const region = createRegion([
      component("123", 0.1, 0.1),
      component("DEMO", 0.25, 0.2),
      component("SCHOOL", 0.5, 0.25),
      component("2026", 0.8, 0.1)
    ]);

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    const finding = findings.find(
      item => item.category === "institution"
    );

    expect(finding).toBeDefined();

    expect(finding?.bounding_box?.x)
      .toBeCloseTo(0.25);

    expect(finding?.bounding_box?.width)
      .toBeCloseTo(0.5);

  });

  it("preserves separate repeated email occurrences", () => {

    const region = createRegion([
      component("demo@example.com", 0.1, 0.3),
      component("demo@example.com", 0.6, 0.3)
    ]);

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    expect(findings).toHaveLength(2);

    expect(findings[0]?.bounding_box?.x)
      .toBeCloseTo(0.1);

    expect(findings[1]?.bounding_box?.x)
      .toBeCloseTo(0.6);

    expect(findings[0]?.finding_id)
      .not.toBe(findings[1]?.finding_id);

  });

  it("retains parent geometry when components are missing", () => {

    const region = emailRegion();

    delete region.components;

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    expect(findings[0]?.bounding_box)
      .toEqual(region.bounding_box);

  });

  it("retains parent geometry for empty components", () => {

    const region = emailRegion();

    region.components = [];

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    expect(findings[0]?.bounding_box)
      .toEqual(region.bounding_box);

  });

  it("retains parent geometry for inconsistent text", () => {

    const region = emailRegion();

    region.components![1]!.text = "UNRELATED";

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    expect(findings[0]?.bounding_box)
      .toEqual(region.bounding_box);

  });

  it("retains parent geometry for invalid coordinates", () => {

    const region = emailRegion();

    region.components![1]!.bounding_box.x = -1;

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    expect(findings[0]?.bounding_box)
      .toEqual(region.bounding_box);

  });

  it("rejects localized geometry outside the parent", () => {

    const region = emailRegion();

    region.components![1]!.bounding_box.y = 0.7;

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    expect(findings[0]?.bounding_box)
      .toEqual(region.bounding_box);

  });

  it("requires manual review for invalid parent geometry", () => {

    const region = emailRegion();

    region.bounding_box.width = -1;

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    expect(findings[0]?.bounding_box)
      .toBeNull();

    expect(findings[0]?.recommended_actions)
      .toEqual(["review_manually"]);

  });

  it("preserves contextual surroundings filtering", () => {

    const region = createRegion([
      component("my", 0.1, 0.1),
      component("school", 0.3, 0.2)
    ]);

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    expect(findings).toHaveLength(0);

  });

  it("does not expose raw email addresses", () => {

    const findings = mapNeuralRegions(
      [emailRegion()],
      "demo"
    );

    expect(JSON.stringify(findings))
      .not.toContain("demo@example.com");

  });

  it("preserves the original region confidence limit", () => {

    const region = emailRegion();

    region.confidence = 0.6;

    const findings = mapNeuralRegions(
      [region],
      "demo"
    );

    expect(findings[0]?.confidence)
      .toBe(0.6);

  });

  it("preserves protection recommendations", () => {

    const findings = mapNeuralRegions(
      [emailRegion()],
      "demo"
    );

    expect(findings[0]?.recommended_actions)
      .toEqual([
        "mask",
        "blur",
        "review_manually"
      ]);

  });

  it("preserves content identifiers", () => {

    const findings = mapNeuralRegions(
      [emailRegion()],
      "content-123"
    );

    expect(findings[0]?.content_id)
      .toBe("content-123");

  });

  it("does not mutate the original OCR region", () => {

    const region = emailRegion();

    const original = JSON.stringify(region);

    mapNeuralRegions([region], "demo");

    expect(JSON.stringify(region))
      .toBe(original);

  });

});

describe("Sensitive match compatibility", () => {

  it("preserves exact email character offsets", () => {

    const text = "CONTACT demo@example.com TODAY";

    const matches = detectSensitiveMatches(
      text,
      "demo"
    );

    expect(matches[0]?.start).toBe(8);

    expect(matches[0]?.end).toBe(24);

  });

  it("preserves separate offsets for repeated emails", () => {

    const text = "demo@example.com demo@example.com";

    const matches = detectSensitiveMatches(
      text,
      "demo"
    );

    expect(matches.map(match => match.start))
      .toEqual([0, 17]);

  });

  it("does not expose raw values in match records", () => {

    const matches = detectSensitiveMatches(
      "demo@example.com",
      "demo"
    );

    expect(JSON.stringify(matches))
      .not.toContain("demo@example.com");

  });

  it("preserves the existing sensitive detector API", () => {

    const findings = detectSensitiveInformation(
      "demo@example.com",
      "demo"
    );

    expect(findings[0]?.category)
      .toBe("email");

    expect(findings[0])
      .not.toHaveProperty("start");

    expect(findings[0])
      .not.toHaveProperty("end");

  });

  it("preserves surroundings match offsets", () => {

    const matches = detectSurroundingsMatches(
      "123 DEMO SCHOOL",
      "demo"
    );

    expect(matches[0]?.start).toBe(4);

    expect(matches[0]?.end).toBe(15);

  });

  it("preserves the existing surroundings detector API", () => {

    const findings = detectSensitiveSurroundings(
      "DEMO SCHOOL",
      "demo"
    );

    expect(findings[0]?.category)
      .toBe("institution");

    expect(findings[0])
      .not.toHaveProperty("start");

    expect(findings[0])
      .not.toHaveProperty("end");

  });

  it("preserves caption protection recommendations", () => {

    const matches = detectSensitiveMatches(
      "demo@example.com",
      "demo",
      "caption"
    );

    expect(matches[0]?.finding.source)
      .toBe("caption");

    expect(matches[0]?.finding.recommended_actions)
      .toEqual([
        "rewrite_caption",
        "review_manually"
      ]);

  });

  it("preserves surroundings context rejection", () => {

    expect(
      detectSurroundingsMatches(
        "my school",
        "demo"
      )
    ).toHaveLength(0);

  });

});
