import {

  restoreTextPolygon,

  polygonToBoundingBox

} from "./polygonGeometry";

import {

  restoreRotatedBox

} from "./rotationGeometry";

import type {

  RotationGeometry

} from "./rotationGeometry";

import type {

  TextPolygon

} from "./polygonGeometry";

import type {

  SpatialTextComponent

} from "./spatialText";

import type {

  BoundingBox

} from "./types";

export function restoreTextComponent(

  component: SpatialTextComponent,

  geometry: RotationGeometry

): SpatialTextComponent | null {

  const restoredPolygons: TextPolygon[] = [];

  for (const polygon of component.polygons ?? []) {

    const restored = restoreTextPolygon(

      polygon,

      geometry

    );

    if (restored) {

      restoredPolygons.push(restored);

    }

  }

  let boundingBox: BoundingBox | null = null;

  const completeGeometry =

    restoredPolygons.length > 0 &&

    restoredPolygons.length ===
      component.polygons?.length;

  if (completeGeometry) {

    const boxes = restoredPolygons.map(

      polygon => polygonToBoundingBox(polygon)

    );

    if (boxes.every(box => box !== null)) {

      const validBoxes = boxes.filter(

        box => box !== null

      );

      const left = Math.min(

        ...validBoxes.map(box => box.x)

      );

      const top = Math.min(

        ...validBoxes.map(box => box.y)

      );

      const right = Math.max(

        ...validBoxes.map(

          box => box.x + box.width

        )

      );

      const bottom = Math.max(

        ...validBoxes.map(

          box => box.y + box.height

        )

      );

      boundingBox = {

        x: left,

        y: top,

        width: right - left,

        height: bottom - top

      };

    }

  }

  const usePolygons = boundingBox !== null;

  if (!boundingBox) {

    boundingBox = restoreRotatedBox(

      component.bounding_box,

      geometry

    );

  }

  if (!boundingBox) {

    return null;

  }

  return {

    text: component.text,

    confidence: component.confidence,

    bounding_box: boundingBox,

    ...(usePolygons

      ? { polygons: restoredPolygons }

      : {})

  };

}

export function restoreTextComponents(

  components: readonly SpatialTextComponent[],

  geometry: RotationGeometry

): SpatialTextComponent[] | undefined {

  if (components.length === 0) {

    return undefined;

  }

  const restored: SpatialTextComponent[] = [];

  for (const component of components) {

    const result = restoreTextComponent(

      component,

      geometry

    );

    if (!result) {

      return undefined;

    }

    restored.push(result);

  }

  return restored;

}
