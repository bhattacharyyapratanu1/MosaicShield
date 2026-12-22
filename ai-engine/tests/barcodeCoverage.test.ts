import { describe, it, expect } from "vitest";
import bwipjs from "bwip-js/node";
import sharp from "sharp";

import {
  detectBarcode
} from "../src/barcodeDetector";

describe("MosaicVision Real Barcode Localization", () => {

  async function generateBarcode(bcid: string) {

    const png = await bwipjs.toBuffer({
      bcid,
      text: "DEMO2026",
      scale: 4,
      paddingwidth: 20,
      paddingheight: 20,
      backgroundcolor: "FFFFFF"
    });

    const { data, info } = await sharp(png)
      .flatten({ background: "#ffffff" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    return {
      pixels: new Uint8ClampedArray(data),
      width: info.width,
      height: info.height
    };

  }

  for (const format of ["datamatrix", "pdf417"]) {

    it(`detects and localizes ${format}`, async () => {

      const image = await generateBarcode(format);

      const findings = detectBarcode(
        image.pixels,
        image.width,
        image.height,
        "localization-test"
      );

      expect(findings).toHaveLength(1);

      const finding = findings[0]!;

      expect(finding.category).toBe("barcode");
      expect(finding.bounding_box).not.toBeNull();

      const box = finding.bounding_box!;

      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.width).toBeGreaterThan(0);
      expect(box.height).toBeGreaterThan(0);
      expect(box.x + box.width).toBeLessThanOrEqual(1);
      expect(box.y + box.height).toBeLessThanOrEqual(1);

    });

    it(`covers dark barcode pixels for ${format}`, async () => {

      const image = await generateBarcode(format);

      const findings = detectBarcode(
        image.pixels,
        image.width,
        image.height,
        "coverage-test"
      );

      const box = findings[0]?.bounding_box;

      expect(box).toBeTruthy();

      if (!box) {
        throw new Error("Missing barcode region.");
      }

      let totalDarkPixels = 0;
      let coveredDarkPixels = 0;

      for (let y = 0; y < image.height; y++) {

        for (let x = 0; x < image.width; x++) {

          const index = (y * image.width + x) * 4;

          const r = image.pixels[index] ?? 255;
          const g = image.pixels[index + 1] ?? 255;
          const b = image.pixels[index + 2] ?? 255;

          if (r < 80 && g < 80 && b < 80) {

            totalDarkPixels++;

            if (
              x >= Math.floor(box.x * image.width) &&
              y >= Math.floor(box.y * image.height) &&
              x < Math.ceil(
                (box.x + box.width) * image.width
              ) &&
              y < Math.ceil(
                (box.y + box.height) * image.height
              )
            ) {
              coveredDarkPixels++;
            }

          }

        }

      }

      expect(totalDarkPixels).toBeGreaterThan(0);

      const coverage =
        coveredDarkPixels / totalDarkPixels;

      console.log(
        `${format} pixel coverage: ${(coverage * 100).toFixed(2)}%`
      );

      expect(coverage).toBe(1);

    });

  }

});
