import type {
  SpatialTextRegion
} from "./spatialText";

import type {
  BoundingBox
} from "./types";

export interface ComponentSpan {

  start: number;

  end: number;

  bounding_box: BoundingBox;

}

function isValidBox(
  box: BoundingBox
): boolean {

  return [

    box.x,
    box.y,
    box.width,
    box.height

  ].every(Number.isFinite)

    && box.x >= 0
    && box.x < 1
    && box.y >= 0
    && box.y < 1
    && box.width > 0
    && box.height > 0
    && box.x + box.width <= 1.000000001
    && box.y + box.height <= 1.000000001;

}

export function buildComponentSpans(

  region: SpatialTextRegion

): ComponentSpan[] | null {

  const components = region.components;

  if (!components?.length) {

    return null;

  }

  if (

    components.map(
      component => component.text
    ).join(" ") !== region.text

  ) {

    return null;

  }

  const spans: ComponentSpan[] = [];

  let offset = 0;

  for (const component of components) {

    if (

      !component.text.trim() ||

      !isValidBox(component.bounding_box)

    ) {

      return null;

    }

    const start = offset;

    const end = start + component.text.length;

    spans.push({

      start,

      end,

      bounding_box: {

        ...component.bounding_box

      }

    });

    offset = end + 1;

  }

  return spans;

}

export function localizeSensitiveSpan(

  region: SpatialTextRegion,

  start: number,

  end: number

): BoundingBox | null {

  if (

    !Number.isInteger(start) ||

    !Number.isInteger(end) ||

    start < 0 ||

    end <= start ||

    end > region.text.length

  ) {

    return null;

  }

  const spans = buildComponentSpans(region);

  if (!spans) {

    return null;

  }

  const matched = spans.filter(

    span =>

      span.start < end &&

      span.end > start

  );

  if (matched.length === 0) {

    return null;

  }

  for (let position = start; position < end; position++) {

    if (/\s/.test(region.text.charAt(position))) {

      continue;

    }

    const covered = matched.some(

      span =>

        span.start <= position &&

        span.end > position

    );

    if (!covered) {

      return null;

    }

  }

  const boxes = matched.map(

    span => span.bounding_box

  );

  const left = Math.min(

    ...boxes.map(box => box.x)

  );

  const top = Math.min(

    ...boxes.map(box => box.y)

  );

  const right = Math.min(

    1,

    Math.max(

      ...boxes.map(box => box.x + box.width)

    )

  );

  const bottom = Math.min(

    1,

    Math.max(

      ...boxes.map(box => box.y + box.height)

    )

  );

  const result: BoundingBox = {

    x: left,

    y: top,

    width: right - left,

    height: bottom - top

  };

  if (!isValidBox(result)) {

    return null;

  }

  return result;

}
