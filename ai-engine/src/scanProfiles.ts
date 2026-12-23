export type ScanProfileName =
  | "quick"
  | "smart"
  | "deep";

export interface ScanProfile {

  name: ScanProfileName;
  angles: readonly number[];
  maxImageDimension: number;
  maxImagePixels: number;

}

export const SCAN_PROFILES:
  Readonly<Record<ScanProfileName, ScanProfile>> =

  Object.freeze({

    quick: Object.freeze({

      name: "quick",
      angles: Object.freeze([0]),
      maxImageDimension: 1600,
      maxImagePixels: 2000000

    }),

    smart: Object.freeze({

      name: "smart",
      angles: Object.freeze([0, -30, 30]),
      maxImageDimension: 2400,
      maxImagePixels: 4000000

    }),

    deep: Object.freeze({

      name: "deep",
      angles: Object.freeze([
        0, -30, 30, -90, 90, 180
      ]),
      maxImageDimension: 2400,
      maxImagePixels: 3000000

    })

  });

export const DEFAULT_SCAN_PROFILE:
  ScanProfileName = "smart";

export function getScanProfile(
  name: ScanProfileName = DEFAULT_SCAN_PROFILE
): ScanProfile {

  if (
    !Object.prototype.hasOwnProperty.call(
      SCAN_PROFILES,
      name
    )
  ) {
    throw new Error("Invalid OCR scan profile.");
  }

  const profile = SCAN_PROFILES[name];

  return {

    ...profile,
    angles: [...profile.angles]

  };

}

export interface ScanDimensions {

  width: number;
  height: number;
  scale: number;
  resized: boolean;

}

export function calculateScanDimensions(

  width: number,
  height: number,
  profile: ScanProfile

): ScanDimensions {

  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error("Invalid scan image dimensions.");
  }

  if (
    !Number.isSafeInteger(
      profile.maxImageDimension
    ) ||
    !Number.isSafeInteger(
      profile.maxImagePixels
    ) ||
    profile.maxImageDimension <= 0 ||
    profile.maxImagePixels <= 0
  ) {
    throw new Error("Invalid scan profile limits.");
  }

  const dimensionScale =

    profile.maxImageDimension /
    Math.max(width, height);

  const pixelScale = Math.sqrt(

    profile.maxImagePixels /
    (width * height)

  );

  const scale = Math.min(

    1,
    dimensionScale,
    pixelScale

  );

  const targetWidth = Math.max(

    1,
    Math.floor(width * scale)

  );

  const targetHeight = Math.max(

    1,
    Math.floor(height * scale)

  );

  return {

    width: targetWidth,
    height: targetHeight,
    scale,

    resized:
      targetWidth !== width ||
      targetHeight !== height

  };

}
