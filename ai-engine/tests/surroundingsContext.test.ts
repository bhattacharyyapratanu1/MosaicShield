import { describe, it, expect } from "vitest";

import {
  detectSensitiveSurroundings
} from "../src/surroundingsDetector";

describe("MosaicVision Contextual Filtering", () => {

  const contentId = "context-test";

  const detect = (text: string) =>
    detectSensitiveSurroundings(text, contentId);

  it("ignores generic school references", () => {
    expect(detect("my school")).toEqual([]);
  });

  it("ignores generic college references", () => {
    expect(detect("our college")).toEqual([]);
  });

  it("ignores going to school", () => {
    expect(detect("going to school")).toEqual([]);
  });

  it("ignores generic university references", () => {
    expect(detect("the local university")).toEqual([]);
  });

  it("ignores generic road descriptions", () => {
    expect(detect("a busy road")).toEqual([]);
  });

  it("ignores generic street descriptions", () => {
    expect(detect("an empty street")).toEqual([]);
  });

  it("ignores ordinary walking references", () => {
    expect(detect("walking along the road")).toEqual([]);
  });

  it("preserves named schools", () => {
    expect(detect("Demo Public School"))
      .toHaveLength(1);
  });

  it("preserves named colleges", () => {
    expect(detect("Demo Engineering College"))
      .toHaveLength(1);
  });

  it("preserves uppercase institution signs", () => {
    expect(detect("DEMO TECHNICAL UNIVERSITY"))
      .toHaveLength(1);
  });

  it("preserves named roads", () => {
    expect(detect("Demo Park Road"))
      .toHaveLength(1);
  });

  it("preserves named streets", () => {
    expect(detect("Demo Central Street"))
      .toHaveLength(1);
  });

  it("preserves named organizations", () => {
    expect(detect("Demo Technologies Pvt Ltd"))
      .toHaveLength(1);
  });

  it("preserves residential identifiers", () => {
    expect(detect("House No. 42"))
      .toHaveLength(1);
  });

  it("preserves vehicle registrations", () => {
    expect(detect("WB00AB1234"))
      .toHaveLength(1);
  });

  it("preserves postal PIN codes", () => {
    expect(detect("PIN Code: 700000"))
      .toHaveLength(1);
  });

  it("handles mixed generic and sensitive text", () => {
    const findings = detect(
      "going to school\nDemo Park Road\nHouse No. 42"
    );

    expect(findings).toHaveLength(2);

    expect(findings.map(f => f.category))
      .toEqual(expect.arrayContaining([
        "location_clue",
        "address"
      ]));
  });

  it("does not expose raw surroundings information", () => {
    const findings = detect("Demo Public School");

    expect(JSON.stringify(findings))
      .not.toContain("Demo Public School");
  });

});
