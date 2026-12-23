import { describe, expect, it } from "vitest";

import {
  SCAN_PROFILES,
  DEFAULT_SCAN_PROFILE,
  getScanProfile,
  calculateScanDimensions
} from "../src/scanProfiles";

import type {
  ScanProfileName
} from "../src/scanProfiles";

describe("MosaicVision Scan Profiles", () => {

  it("uses smart scanning by default", () => {
    expect(DEFAULT_SCAN_PROFILE).toBe("smart");
    expect(getScanProfile().name).toBe("smart");
  });

  it("provides three scanning profiles", () => {
    expect(Object.keys(SCAN_PROFILES))
      .toEqual(["quick", "smart", "deep"]);
  });

  it("uses one orientation for quick scanning", () => {
    expect(getScanProfile("quick").angles)
      .toEqual([0]);
  });

  it("uses three orientations for smart scanning", () => {
    expect(getScanProfile("smart").angles)
      .toEqual([0, -30, 30]);
  });

  it("uses six orientations for deep scanning", () => {
    expect(getScanProfile("deep").angles)
      .toEqual([0, -30, 30, -90, 90, 180]);
  });

  it("preserves small image dimensions", () => {

    const result = calculateScanDimensions(
      800, 600, getScanProfile("quick")
    );

    expect(result.width).toBe(800);
    expect(result.height).toBe(600);
    expect(result.scale).toBe(1);
    expect(result.resized).toBe(false);

  });

  it("does not upscale small images", () => {

    const result = calculateScanDimensions(
      100, 100, getScanProfile("deep")
    );

    expect(result.width).toBe(100);
    expect(result.height).toBe(100);

  });

  it("limits large landscape images", () => {

    const result = calculateScanDimensions(
      4096, 2304, getScanProfile("quick")
    );

    expect(result.width).toBe(1600);
    expect(result.height).toBe(900);
    expect(result.resized).toBe(true);

  });

  it("limits large portrait images", () => {

    const result = calculateScanDimensions(
      2304, 4096, getScanProfile("quick")
    );

    expect(result.width).toBe(900);
    expect(result.height).toBe(1600);

  });

  it("enforces the maximum pixel budget", () => {

    const profile = getScanProfile("smart");

    const result = calculateScanDimensions(
      4000, 4000, profile
    );

    expect(result.width * result.height)
      .toBeLessThanOrEqual(profile.maxImagePixels);

    expect(result.width).toBe(2000);
    expect(result.height).toBe(2000);

  });

  it("preserves the aspect ratio approximately", () => {

    const result = calculateScanDimensions(
      4096, 2304, getScanProfile("smart")
    );

    expect(result.width / result.height)
      .toBeCloseTo(4096 / 2304, 2);

  });

  it("supports extremely narrow images", () => {

    const result = calculateScanDimensions(
      1, 10000, getScanProfile("quick")
    );

    expect(result.width).toBe(1);
    expect(result.height).toBe(1600);

  });

  it("rejects zero dimensions", () => {

    expect(() => calculateScanDimensions(
      0, 600, getScanProfile()
    )).toThrow();

  });

  it("rejects negative dimensions", () => {

    expect(() => calculateScanDimensions(
      -800, 600, getScanProfile()
    )).toThrow();

  });

  it("rejects fractional dimensions", () => {

    expect(() => calculateScanDimensions(
      800.5, 600, getScanProfile()
    )).toThrow();

  });

  it("rejects nonfinite dimensions", () => {

    expect(() => calculateScanDimensions(
      Infinity, 600, getScanProfile()
    )).toThrow();

  });

  it("rejects invalid scan profiles", () => {

    expect(() => getScanProfile(
      "unknown" as ScanProfileName
    )).toThrow("Invalid OCR scan profile.");

  });

  it("rejects invalid resolution limits", () => {

    expect(() => calculateScanDimensions(
      800, 600,
      {
        ...getScanProfile(),
        maxImageDimension: 0
      }
    )).toThrow();

  });

  it("rejects invalid pixel budgets", () => {

    expect(() => calculateScanDimensions(
      800, 600,
      {
        ...getScanProfile(),
        maxImagePixels: -1
      }
    )).toThrow();

  });

  it("returns independent profile configurations", () => {

    const first = getScanProfile("smart");
    const second = getScanProfile("smart");

    expect(first).not.toBe(second);
    expect(first.angles).not.toBe(second.angles);
    expect(first).toEqual(second);

  });

  it("protects the original profile definitions", () => {

    expect(Object.isFrozen(SCAN_PROFILES))
      .toBe(true);

    expect(Object.isFrozen(SCAN_PROFILES.smart))
      .toBe(true);

    expect(Object.isFrozen(
      SCAN_PROFILES.smart.angles
    )).toBe(true);

  });

  it("allows higher resolution in deep scanning", () => {

    const quick = calculateScanDimensions(
      4096, 2304, getScanProfile("quick")
    );

    const deep = calculateScanDimensions(
      4096, 2304, getScanProfile("deep")
    );

    expect(deep.width).toBeGreaterThan(quick.width);
    expect(deep.height).toBeGreaterThan(quick.height);

  });

});
