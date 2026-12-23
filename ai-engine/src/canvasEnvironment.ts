export type OCRCanvas =
  HTMLCanvasElement | OffscreenCanvas;

export type OCRCanvasContext =
  CanvasRenderingContext2D |
  OffscreenCanvasRenderingContext2D;

export function isDocumentEnvironment(): boolean {

  return (
    typeof document !== "undefined" &&
    typeof document.createElement === "function"
  );

}

export function supportsOffscreenCanvas(): boolean {

  return typeof OffscreenCanvas === "function";

}

export function createOCRCanvas(
  width: number,
  height: number
): OCRCanvas {

  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new Error("Invalid OCR canvas dimensions.");
  }

  if (isDocumentEnvironment()) {

    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = height;

    return canvas;

  }

  if (supportsOffscreenCanvas()) {

    return new OffscreenCanvas(width, height);

  }

  throw new Error(
    "No supported OCR canvas environment is available."
  );

}

export function getOCRCanvasContext(
  canvas: OCRCanvas
): OCRCanvasContext {

  const context = canvas.getContext("2d");

  if (!context) {

    throw new Error(
      "Could not initialize OCR canvas context."
    );

  }

  return context;

}

export function releaseOCRCanvas(
  canvas: OCRCanvas
): void {

  canvas.width = 0;
  canvas.height = 0;

}
