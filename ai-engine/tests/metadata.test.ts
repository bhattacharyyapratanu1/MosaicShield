// MosaicShield - Metadata extraction tests
// All image metadata is synthetic.

import { describe, it, expect } from "vitest";
import sharp from "sharp";
import { extractImageMetadata } from "../src/metadata";

describe("MosaicVision Metadata Engine", () => {

  it("extracts GPS coordinates from an image", async () => {

    const image = await sharp({
      create: {
        width: 200,
        height: 200,
        channels: 3,
        background: "white"
      }
    })
      .jpeg()
      .withExif({
        IFD3: {
          GPSLatitudeRef: "N",
          GPSLatitude: "22/1 30/1 0/1",
          GPSLongitudeRef: "E",
          GPSLongitude: "88/1 30/1 0/1"
        }
      })
      .toBuffer();

    const result = await extractImageMetadata(image);

    expect(result.status).toBe("success");
    expect(result.has_gps).toBe(true);
    expect(result.latitude).toBeCloseTo(22.5, 3);
    expect(result.longitude).toBeCloseTo(88.5, 3);

  });

  it("handles images without GPS metadata", async () => {

    const image = await sharp({
      create: {
        width: 200,
        height: 200,
        channels: 3,
        background: "white"
      }
    })
      .jpeg()
      .toBuffer();

    const result = await extractImageMetadata(image);

    expect(result.has_gps).toBe(false);
    expect(result.latitude).toBeNull();
    expect(result.longitude).toBeNull();

  });

  it("extracts camera information", async () => {

    const image = await sharp({
      create: {
        width: 200,
        height: 200,
        channels: 3,
        background: "white"
      }
    })
      .jpeg()
      .withExif({
        IFD0: {
          Make: "MosaicShield Demo",
          Model: "Synthetic Camera"
        }
      })
      .toBuffer();

    const result = await extractImageMetadata(image);

    expect(result.camera_make).toBe("MosaicShield Demo");
    expect(result.camera_model).toBe("Synthetic Camera");

  });

  it("handles invalid image data safely", async () => {

    const image = Buffer.from("Not a valid image");

    const result = await extractImageMetadata(image);

    expect(result.has_gps).toBe(false);
    expect(result.latitude).toBeNull();
    expect(result.longitude).toBeNull();
    expect(result.status).not.toBe("success");

  });

});

