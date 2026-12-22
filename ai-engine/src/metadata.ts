// MosaicShield - MosaicVision
// Local image metadata extraction

import exifr from "exifr";

export interface ImageMetadata {
  latitude: number | null;
  longitude: number | null;
  captured_at: string | null;
  camera_make: string | null;
  camera_model: string | null;
  has_gps: boolean;
  status: "success" | "unavailable" | "error";
}

export async function extractImageMetadata(
  image: Blob | ArrayBuffer | Uint8Array
): Promise<ImageMetadata> {

  const empty: ImageMetadata = {
    latitude: null,
    longitude: null,
    captured_at: null,
    camera_make: null,
    camera_model: null,
    has_gps: false,
    status: "unavailable"
  };

  try {
    const data = await exifr.parse(image, {
      gps: true,
      exif: true,
      tiff: true
    });

    if (!data) {
      return empty;
    }

    const latitude =
      typeof data.latitude === "number" &&
      Number.isFinite(data.latitude) &&
      Math.abs(data.latitude) <= 90
        ? data.latitude
        : null;

    const longitude =
      typeof data.longitude === "number" &&
      Number.isFinite(data.longitude) &&
      Math.abs(data.longitude) <= 180
        ? data.longitude
        : null;

    const capturedAt =
      data.DateTimeOriginal instanceof Date &&
      Number.isFinite(data.DateTimeOriginal.getTime())
        ? data.DateTimeOriginal.toISOString()
        : null;

    return {
      latitude,
      longitude,
      captured_at: capturedAt,
      camera_make:
        typeof data.Make === "string"
          ? data.Make
          : null,
      camera_model:
        typeof data.Model === "string"
          ? data.Model
          : null,
      has_gps:
        latitude !== null && longitude !== null,
      status: "success"
    };

  } catch {
    return {
      ...empty,
      status: "error"
    };
  }
}
