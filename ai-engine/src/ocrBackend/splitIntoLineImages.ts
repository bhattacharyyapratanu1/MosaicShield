import cv from "@techstark/opencv-js";

import { MosaicImageRaw } from "./imageRaw";
import { OpenCVResourceScope } from "./resourceScope";

import type { RawImageData } from "./imageRaw";

type Point = [number, number];

interface ExtractedLine {
  box: number[][];
  image: MosaicImageRaw;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(
    a[0] - b[0],
    a[1] - b[1]
  );
}

function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function toImageData(image: RawImageData): ImageData {

  return new ImageData(
    Uint8ClampedArray.from(image.data),
    image.width,
    image.height
  );

}

function rectanglePoints(
  center: { x: number; y: number },
  width: number,
  height: number,
  angle: number
): Point[] {

  const radians = angle * Math.PI / 180;

  const cos = Math.cos(radians);
  const sin = Math.sin(radians);

  const corners: Point[] = [
    [-width / 2, -height / 2],
    [width / 2, -height / 2],
    [width / 2, height / 2],
    [-width / 2, height / 2]
  ];

  return corners.map(([x, y]): Point => [
    center.x + x * cos - y * sin,
    center.y + x * sin + y * cos
  ]);

}

function cropTextRegion(
  source: cv.Mat,
  points: Point[]
): MosaicImageRaw | null {

  const scope = new OpenCVResourceScope();

  try {

    let corners = [...points];

    let width = Math.round(
      Math.max(
        distance(corners[0]!, corners[1]!),
        distance(corners[2]!, corners[3]!)
      )
    );

    let height = Math.round(
      Math.max(
        distance(corners[0]!, corners[3]!),
        distance(corners[1]!, corners[2]!)
      )
    );

    if (width <= 3 || height <= 3) {
      return null;
    }

    if (height / width >= 1.5) {

      corners = [
        corners[1]!,
        corners[2]!,
        corners[3]!,
        corners[0]!
      ];

      [width, height] = [height, width];

    }

    // Normalize the reading direction after landscape rotation.
    const dx = corners[1]![0] - corners[0]![0];
    const dy = corners[1]![1] - corners[0]![1];

    const reverseDirection =
      Math.abs(dx) >= Math.abs(dy)
        ? dx < 0
        : dy < 0;

    if (reverseDirection) {

      corners = [
        corners[2]!,
        corners[3]!,
        corners[0]!,
        corners[1]!
      ];

    }

    const sourcePoints = scope.track(
      cv.matFromArray(
        4,
        1,
        cv.CV_32FC2,
        corners.flat()
      )
    );

    const destinationPoints = scope.track(
      cv.matFromArray(
        4,
        1,
        cv.CV_32FC2,
        [
          0, 0,
          width - 1, 0,
          width - 1, height - 1,
          0, height - 1
        ]
      )
    );

    const transform = scope.track(
      cv.getPerspectiveTransform(
        sourcePoints,
        destinationPoints
      )
    );

    const destination = scope.track(
      new cv.Mat()
    );

    cv.warpPerspective(
      source,
      destination,
      transform,
      new cv.Size(width, height),
      cv.INTER_CUBIC,
      cv.BORDER_REPLICATE,
      new cv.Scalar()
    );

    return new MosaicImageRaw({
      data: destination.data,
      width: destination.cols,
      height: destination.rows
    });

  } finally {

    scope.dispose();

  }

}

export async function splitIntoLineImages(
  image: RawImageData,
  sourceImage: RawImageData
): Promise<ExtractedLine[]> {

  const scope = new OpenCVResourceScope();

  const results: ExtractedLine[] = [];

  try {

    const detection = scope.track(
      cv.matFromImageData(
        toImageData(image)
      )
    );

    const source = scope.track(
      cv.matFromImageData(
        toImageData(sourceImage)
      )
    );

    cv.cvtColor(
      detection,
      detection,
      cv.COLOR_RGBA2GRAY,
      0
    );

    const contours = scope.track(
      new cv.MatVector()
    );

    const hierarchy = scope.track(
      new cv.Mat()
    );

    cv.findContours(
      detection,
      contours,
      hierarchy,
      cv.RETR_LIST,
      cv.CHAIN_APPROX_SIMPLE
    );

    const scaleX =
      sourceImage.width / image.width;

    const scaleY =
      sourceImage.height / image.height;

    for (
      let index = 0;
      index < contours.size();
      index++
    ) {

      const contourScope =
        new OpenCVResourceScope();

      try {

        const contour = contourScope.track(
          contours.get(index)
        );

        const rectangle =
          cv.minAreaRect(contour);

        const width = rectangle.size.width;
        const height = rectangle.size.height;

        if (
          !Number.isFinite(width) ||
          !Number.isFinite(height) ||
          Math.min(width, height) < 3
        ) {
          continue;
        }

        const area = width * height;
        const perimeter = 2 * (width + height);

        const expansion =
          area * 1.5 / perimeter;

        const expandedWidth =
          width + 2 * expansion;

        const expandedHeight =
          height + 2 * expansion;

        if (
          Math.min(
            expandedWidth,
            expandedHeight
          ) < 5
        ) {
          continue;
        }

        const points = rectanglePoints(
          rectangle.center,
          expandedWidth,
          expandedHeight,
          rectangle.angle
        ).map(([x, y]): Point => [

          clamp(
            x * scaleX,
            0,
            sourceImage.width - 1
          ),

          clamp(
            y * scaleY,
            0,
            sourceImage.height - 1
          )

        ]);

        const cropped = cropTextRegion(
          source,
          points
        );

        if (cropped) {

          results.push({
            box: points,
            image: cropped
          });

        }

      } finally {

        contourScope.dispose();

      }

    }

    return results;

  } finally {

    scope.dispose();

  }

}
