import {
  describe,
  expect,
  it
} from "vitest";

import {
  buildProtectiveRegions
} from "../src/protectiveRegions";

import type {
  PrivacyFinding
} from "../src/types";

function finding(
  overrides: Partial<PrivacyFinding> = {}
): PrivacyFinding {

  return {

    finding_id: crypto.randomUUID(),

    content_id: "test-image",

    category: "institution",

    display_value: "[Hidden institution name]",

    confidence: 0.75,

    severity: "moderate",

    source: "ocr",

    bounding_box: {
      x: 0.2,
      y: 0.3,
      width: 0.4,
      height: 0.1
    },

    explanation: "Synthetic privacy finding.",

    recommended_actions: [
      "mask",
      "review_manually"
    ],

    ...overrides

  };

}

describe("Protective region consolidation", () => {

  it("handles empty findings", () => {

    expect(
      buildProtectiveRegions([])
    ).toEqual([]);

  });

  it("creates a single protective region", () => {

    const input = finding();

    const regions = buildProtectiveRegions([
      input
    ]);

    expect(regions).toHaveLength(1);

    expect(regions[0]?.bounding_box)
      .toEqual(input.bounding_box);

    expect(regions[0]?.finding_ids)
      .toEqual([input.finding_id]);

  });

  it("groups identical OCR regions", () => {

    const a = finding();
    const b = finding();

    const regions = buildProtectiveRegions([
      a, b
    ]);

    expect(regions).toHaveLength(1);

    expect(regions[0]?.finding_ids)
      .toEqual([
        a.finding_id,
        b.finding_id
      ]);

  });

  it("groups strongly overlapping OCR regions", () => {

    const a = finding();

    const b = finding({

      bounding_box: {
        x: 0.21,
        y: 0.305,
        width: 0.4,
        height: 0.1
      }

    });

    expect(
      buildProtectiveRegions([a, b])
    ).toHaveLength(1);

  });

  it("preserves the full protective coverage", () => {

    const regions = buildProtectiveRegions([

      finding(),

      finding({

        bounding_box: {
          x: 0.21,
          y: 0.305,
          width: 0.4,
          height: 0.1
        }

      })

    ]);

    const box = regions[0]?.bounding_box;

    expect(box?.x).toBeCloseTo(0.2);
    expect(box?.y).toBeCloseTo(0.3);
    expect(box?.width).toBeCloseTo(0.41);
    expect(box?.height).toBeCloseTo(0.105);

  });

  it("preserves separate spatial regions", () => {

    const regions = buildProtectiveRegions([

      finding(),

      finding({

        bounding_box: {
          x: 0.7,
          y: 0.7,
          width: 0.2,
          height: 0.1
        }

      })

    ]);

    expect(regions).toHaveLength(2);

  });

  it("preserves different privacy categories", () => {

    expect(

      buildProtectiveRegions([

        finding(),

        finding({
          category: "email"
        })

      ])

    ).toHaveLength(2);

  });

  it("preserves different content identifiers", () => {

    expect(

      buildProtectiveRegions([

        finding(),

        finding({
          content_id: "another-image"
        })

      ])

    ).toHaveLength(2);

  });

  it("does not merge computer vision findings", () => {

    expect(

      buildProtectiveRegions([

        finding({
          category: "face",
          source: "computer_vision"
        }),

        finding({
          category: "face",
          source: "computer_vision"
        })

      ])

    ).toHaveLength(2);

  });

  it("does not merge OCR into non-OCR regions", () => {

    expect(

      buildProtectiveRegions([

        finding({
          source: "caption"
        }),

        finding({
          source: "ocr"
        })

      ])

    ).toHaveLength(2);

  });

  it("does not merge non-OCR into OCR regions", () => {

    expect(

      buildProtectiveRegions([

        finding({
          source: "ocr"
        }),

        finding({
          source: "caption"
        })

      ])

    ).toHaveLength(2);

  });

  it("preserves the highest confidence", () => {

    const regions = buildProtectiveRegions([

      finding({
        confidence: 0.65
      }),

      finding({
        confidence: 0.95
      })

    ]);

    expect(regions[0]?.confidence)
      .toBe(0.95);

  });

  it("combines recommended actions", () => {

    const regions = buildProtectiveRegions([

      finding({
        recommended_actions: ["mask"]
      }),

      finding({
        recommended_actions: [
          "blur",
          "review_manually"
        ]
      })

    ]);

    expect(regions[0]?.recommended_actions)
      .toEqual([
        "mask",
        "blur",
        "review_manually"
      ]);

  });

  it("does not create regions without coordinates", () => {

    expect(

      buildProtectiveRegions([

        finding({
          bounding_box: null
        })

      ])

    ).toEqual([]);

  });

  it("rejects invalid bounding boxes", () => {

    expect(

      buildProtectiveRegions([

        finding({

          bounding_box: {
            x: 1,
            y: 0.2,
            width: 0.1,
            height: 0.1
          }

        })

      ])

    ).toEqual([]);

  });

  it("does not mutate original findings", () => {

    const inputs = [
      finding(),
      finding()
    ];

    const original = JSON.stringify(inputs);

    buildProtectiveRegions(inputs);

    expect(JSON.stringify(inputs))
      .toBe(original);

  });

  it("does not duplicate linked finding IDs", () => {

    const input = finding();

    const regions = buildProtectiveRegions([
      input,
      input
    ]);

    expect(regions[0]?.finding_ids)
      .toEqual([input.finding_id]);

  });

  it("prevents uncontrolled chain merging", () => {

    const regions = buildProtectiveRegions([

      finding({

        bounding_box: {
          x: 0.2,
          y: 0.3,
          width: 0.4,
          height: 0.1
        }

      }),

      finding({

        bounding_box: {
          x: 0.24,
          y: 0.3,
          width: 0.4,
          height: 0.1
        }

      }),

      finding({

        bounding_box: {
          x: 0.28,
          y: 0.3,
          width: 0.4,
          height: 0.1
        }

      })

    ]);

    expect(regions).toHaveLength(2);

  });

  it("preserves oversized regions for review", () => {

    const regions = buildProtectiveRegions([

      finding(),

      finding({

        bounding_box: {
          x: 0.1,
          y: 0.1,
          width: 0.8,
          height: 0.8
        }

      })

    ]);

    expect(regions).toHaveLength(2);

  });

  it("handles invalid confidence safely", () => {

    const regions = buildProtectiveRegions([

      finding({
        confidence: Number.NaN
      })

    ]);

    expect(regions[0]?.confidence)
      .toBe(0);

  });

});
