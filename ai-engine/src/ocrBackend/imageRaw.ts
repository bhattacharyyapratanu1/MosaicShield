import { ImageRawBase } from "@gutenye/ocr-common";

export interface RawImageData {
  data: Uint8Array | Uint8ClampedArray;
  width: number;
  height: number;
}

export interface ImageSizeOptions {
  width?: number;
  height?: number;
}

export interface ImageLineBox {
  box: number[][];
}

function validateDimensions(
  width: number,
  height: number
): void {

  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isSafeInteger(width * height * 4)
  ) {
    throw new Error("Invalid OCR image dimensions.");
  }

}

function getContext(
  canvas: OffscreenCanvas
): OffscreenCanvasRenderingContext2D {

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not initialize OCR canvas.");
  }

  return context;

}

export class MosaicImageRaw extends ImageRawBase {

  declare data: Uint8ClampedArray;

  constructor(input: RawImageData) {

    validateDimensions(input.width, input.height);

    if (input.data.length !== input.width * input.height * 4) {
      throw new Error("Invalid OCR pixel data length.");
    }

    super({
      data: Uint8ClampedArray.from(input.data),
      width: input.width,
      height: input.height
    });

  }

  static async open(
    _url: string
  ): Promise<MosaicImageRaw> {

    throw new Error(
      "URL-based image loading is disabled. Supply local image pixels."
    );

  }

  private createCanvas(): OffscreenCanvas {

    const canvas = new OffscreenCanvas(
      this.width,
      this.height
    );

    try {

      const context = getContext(canvas);

      context.putImageData(
        new ImageData(
          Uint8ClampedArray.from(this.data),
          this.width,
          this.height
        ),
        0,
        0
      );

      return canvas;

    } catch (error) {

      canvas.width = 0;
      canvas.height = 0;

      throw error;

    }

  }

  async resize(
    options: ImageSizeOptions
  ): Promise<this> {

    if (
      options.width === undefined &&
      options.height === undefined
    ) {
      throw new Error("OCR resize dimensions are missing.");
    }

    const width = options.width ??
      Math.max(
        1,
        Math.round(
          this.width / this.height * options.height!
        )
      );

    const height = options.height ??
      Math.max(
        1,
        Math.round(
          this.height / this.width * options.width!
        )
      );

    validateDimensions(width, height);

    if (
      width === this.width &&
      height === this.height
    ) {
      return this;
    }

    const source = this.createCanvas();

    let target: OffscreenCanvas | null = null;

    try {

      target = new OffscreenCanvas(width, height);

      const context = getContext(target);

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";

      context.drawImage(
        source,
        0,
        0,
        width,
        height
      );

      const pixels = context.getImageData(
        0,
        0,
        width,
        height
      );

      this.data = pixels.data;
      this.width = width;
      this.height = height;

      return this;

    } finally {

      source.width = 0;
      source.height = 0;

      if (target) {
        target.width = 0;
        target.height = 0;
      }

    }

  }

  async drawBox(
    _lineImages: ImageLineBox[]
  ): Promise<this> {

    return this;

  }

  async write(
    _path: string
  ): Promise<void> {

    throw new Error(
      "OCR debug image export is disabled for privacy."
    );

  }

}
