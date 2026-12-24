import {
  describe,
  expect,
  it
} from "vitest";

import {
  calculateScanDimensions,
  getScanProfile
} from "../src/scanProfiles";

import type {
  ScanProfileName
} from "../src/scanProfiles";

const profiles: ScanProfileName[] = [
  "quick",
  "smart",
  "deep"
];

const images = [

  {
    name: "Landscape photograph",
    width: 4096,
    height: 2304
  },

  {
    name: "Portrait photograph",
    width: 2304,
    height: 4096
  },

  {
    name: "Square photograph",
    width: 4000,
    height: 4000
  },

  {
    name: "Small photograph",
    width: 800,
    height: 600
  },

  {
    name: "Odd-sized photograph",
    width: 4031,
    height: 3023
  }

];

const regions = [

  {
    x: 0.25,
    y: 0.30,
    width: 0.50,
    height: 0.25
  },

  {
    x: 0,
    y: 0,
    width: 0.10,
    height: 0.10
  },

  {
    x: 0.90,
    y: 0.90,
    width: 0.10,
    height: 0.10
  },

  {
    x: 0.45,
    y: 0.45,
    width: 0.01,
    height: 0.01
  }

];

describe("Adaptive OCR coordinate geometry", () => {

  for (const image of images) {

    for (const profileName of profiles) {

      it(
        `preserves normalized regions: ${image.name} / ${profileName}`,
        () => {

          const profile =
            getScanProfile(profileName);

          const scan =
            calculateScanDimensions(

              image.width,

              image.height,

              profile

            );

          for (const region of regions) {

            const left = Math.round(
              region.x * scan.width
            );

            const top = Math.round(
              region.y * scan.height
            );

            const right = Math.round(
              (region.x + region.width) *
              scan.width
            );

            const bottom = Math.round(
              (region.y + region.height) *
              scan.height
            );

            const normalized = {

              x: left / scan.width,

              y: top / scan.height,

              width:
                (right - left) / scan.width,

              height:
                (bottom - top) / scan.height

            };

            const toleranceX =
              1 / scan.width + 1e-10;

            const toleranceY =
              1 / scan.height + 1e-10;

            expect(
              Math.abs(normalized.x - region.x)
            ).toBeLessThanOrEqual(toleranceX);

            expect(
              Math.abs(normalized.y - region.y)
            ).toBeLessThanOrEqual(toleranceY);

            expect(
              Math.abs(
                normalized.width - region.width
              )
            ).toBeLessThanOrEqual(toleranceX);

            expect(
              Math.abs(
                normalized.height - region.height
              )
            ).toBeLessThanOrEqual(toleranceY);

            expect(normalized.x)
              .toBeGreaterThanOrEqual(0);

            expect(normalized.y)
              .toBeGreaterThanOrEqual(0);

            expect(
              normalized.x + normalized.width
            ).toBeLessThanOrEqual(1 + 1e-10);

            expect(
              normalized.y + normalized.height
            ).toBeLessThanOrEqual(1 + 1e-10);

          }

        }

      );

    }

  }

  for (const profileName of profiles) {

    it(
      `restores original pixel positions: ${profileName}`,
      () => {

        const originalWidth = 4096;

        const originalHeight = 2304;

        const scan = calculateScanDimensions(

          originalWidth,

          originalHeight,

          getScanProfile(profileName)

        );

        const originalX = 1024;

        const originalY = 576;

        const scanX = Math.round(

          originalX /
          originalWidth *
          scan.width

        );

        const scanY = Math.round(

          originalY /
          originalHeight *
          scan.height

        );

        const restoredX =

          scanX /
          scan.width *
          originalWidth;

        const restoredY =

          scanY /
          scan.height *
          originalHeight;

        expect(
          Math.abs(restoredX - originalX)
        ).toBeLessThanOrEqual(

          originalWidth / scan.width

        );

        expect(
          Math.abs(restoredY - originalY)
        ).toBeLessThanOrEqual(

          originalHeight / scan.height

        );

      }

    );

  }

});
