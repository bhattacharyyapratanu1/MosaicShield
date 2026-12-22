import { describe, it, expect } from "vitest";

import {
  BarcodeFormat,
  ResultPoint
} from "@zxing/library";

import {
  localizeBarcode
} from "../src/barcodeLocalizer";

describe("MosaicVision Barcode Localization", () => {

  const matrixPoints = [
    new ResultPoint(82, 82),
    new ResultPoint(82, 189),
    new ResultPoint(189, 189),
    new ResultPoint(189, 82)
  ];

  it("localizes Data Matrix codes", () => {

    const box = localizeBarcode(
      matrixPoints,
      BarcodeFormat.DATA_MATRIX,
      272,
      272
    );

    expect(box).not.toBeNull();

  });

  it("localizes PDF417 barcodes", () => {

    const points = [
      new ResultPoint(80, 80),
      new ResultPoint(80, 163),
      new ResultPoint(492, 80),
      new ResultPoint(492, 163),
      new ResultPoint(148, 80),
      new ResultPoint(148, 163),
      new ResultPoint(420, 80),
      new ResultPoint(420, 163)
    ];

    const box = localizeBarcode(
      points,
      BarcodeFormat.PDF_417,
      572,
      244
    );

    expect(box).not.toBeNull();

  });

  it("returns normalized coordinates", () => {

    const box = localizeBarcode(
      matrixPoints,
      BarcodeFormat.DATA_MATRIX,
      272,
      272
    )!;

    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.width).toBeGreaterThan(0);
    expect(box.height).toBeGreaterThan(0);
    expect(box.x + box.width).toBeLessThanOrEqual(1);
    expect(box.y + box.height).toBeLessThanOrEqual(1);

  });

  it("includes padding around detected points", () => {

    const box = localizeBarcode(
      matrixPoints,
      BarcodeFormat.DATA_MATRIX,
      272,
      272
    )!;

    expect(box.x * 272).toBeLessThan(82);
    expect(box.y * 272).toBeLessThan(82);

    expect((box.x + box.width) * 272)
      .toBeGreaterThan(189);

    expect((box.y + box.height) * 272)
      .toBeGreaterThan(189);

  });

  it("does not invent linear barcode boundaries", () => {

    const points = [
      new ResultPoint(102, 224),
      new ResultPoint(894, 224)
    ];

    const box = localizeBarcode(
      points,
      BarcodeFormat.CODE_128,
      1004,
      449
    );

    expect(box).toBeNull();

  });

  it("rejects insufficient localization points", () => {

    const box = localizeBarcode(
      [new ResultPoint(20, 20)],
      BarcodeFormat.DATA_MATRIX,
      200,
      200
    );

    expect(box).toBeNull();

  });

  it("rejects invalid image dimensions", () => {

    const box = localizeBarcode(
      matrixPoints,
      BarcodeFormat.DATA_MATRIX,
      0,
      272
    );

    expect(box).toBeNull();

  });

  it("clamps regions to image boundaries", () => {

    const points = [
      new ResultPoint(1, 1),
      new ResultPoint(1, 99),
      new ResultPoint(99, 99),
      new ResultPoint(99, 1)
    ];

    const box = localizeBarcode(
      points,
      BarcodeFormat.DATA_MATRIX,
      100,
      100
    );

    expect(box).toEqual({
      x: 0,
      y: 0,
      width: 1,
      height: 1
    });

  });

  it("rejects degenerate regions", () => {

    const points = [
      new ResultPoint(50, 50),
      new ResultPoint(50, 50),
      new ResultPoint(50, 50),
      new ResultPoint(50, 50)
    ];

    expect(localizeBarcode(
      points,
      BarcodeFormat.DATA_MATRIX,
      100,
      100
    )).toBeNull();

  });

});
