import {
  registerBackend
} from "@gutenye/ocr-common";

import {
  InferenceSession
} from "onnxruntime-web";

import cv from "@techstark/opencv-js";

import { MosaicImageRaw } from "./imageRaw";

import { MosaicFileUtils } from "./fileUtils";

import {
  splitIntoLineImages
} from "./splitIntoLineImages";

let registrationPromise: Promise<void> | null = null;

async function waitForOpenCV(): Promise<void> {

  const start = performance.now();

  while (
    typeof cv.Mat !== "function" ||
    typeof cv.matFromImageData !== "function" ||
    typeof cv.findContours !== "function" ||
    typeof cv.warpPerspective !== "function"
  ) {

    if (performance.now() - start > 30000) {

      throw new Error(
        "OpenCV initialization timed out."
      );

    }

    await new Promise<void>(resolve =>
      setTimeout(resolve, 100)
    );

  }

}

export function registerMosaicOCRBackend(): Promise<void> {

  if (registrationPromise) {

    return registrationPromise;

  }

  registrationPromise = (async () => {

    await waitForOpenCV();

    registerBackend({

      FileUtils: MosaicFileUtils,

      ImageRaw: MosaicImageRaw,

      InferenceSession,

      splitIntoLineImages,

      defaultModels: undefined

    });

  })().catch(error => {

    registrationPromise = null;

    throw error;

  });

  return registrationPromise;

}
