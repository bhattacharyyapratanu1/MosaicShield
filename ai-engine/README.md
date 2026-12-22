# MosaicVision - AI Privacy Analysis Engine

Part of the MosaicShield Personal AI Privacy Copilot.

## Overview

MosaicVision is a local-first privacy analysis engine
designed to detect sensitive information in images,
image metadata and social media captions.

It provides structured privacy findings and image
coordinates for future protective editing.

## Development Status

Version: 0.1.0

Status: Initial functional prototype

Branch: ai-engine

Development Lead: Pratanu Bhattacharyya

## Implemented Features

- Local OCR-based image text extraction
- Sensitive email address detection
- Indian mobile number detection
- Possible PAN and Aadhaar number detection
- Student identity number detection
- Image metadata extraction
- Embedded GPS exposure detection
- Normalized word-level bounding boxes
- Sensitive region mapping
- Social media caption analysis
- Structured privacy findings
- Masked sensitive values in analysis output
- Partial analysis and failure handling
- Central TypeScript engine entry point

## Technology Stack

- TypeScript
- Node.js
- Tesseract.js
- Exifr
- Vitest
- Sharp for synthetic test image generation

## Installation

Run from the ai-engine directory:

    npm ci

## Verification

    npm run typecheck
    npm test

## Engine Usage

    import { analyzeImage } from "./src/index";

    const result = await analyzeImage({
      content_id: crypto.randomUUID(),
      image: imageFile,
      dimensions: {
        width: imageWidth,
        height: imageHeight
      },
      caption: "Optional social media caption"
    });

The image dimensions must correspond to the same
orientation-corrected image used for OCR and editing.

Browser integration remains to be verified.

## Project Structure

    ai-engine/
    |-- src/
    |   |-- index.ts
    |   |-- types.ts
    |   |-- patterns.ts
    |   |-- detector.ts
    |   |-- ocr.ts
    |   |-- metadata.ts
    |   |-- regionMapper.ts
    |   |-- analyzer.ts
    |-- tests/
    |   |-- detector.test.ts
    |   |-- ocr.test.ts
    |   |-- metadata.test.ts
    |   |-- boundingBox.test.ts
    |   |-- regionMapper.test.ts
    |   |-- analyzer.test.ts
    |   |-- resilience.test.ts
    |-- package.json
    |-- package-lock.json
    |-- tsconfig.json
    |-- README.md

## Automated Testing

Verified on December 22, 2026.

| Test Module | Passed |
| --- | ---: |
| Sensitive information detection | 12 |
| OCR image scanning | 1 |
| Metadata extraction | 4 |
| Bounding box detection | 5 |
| Sensitive region mapping | 8 |
| Unified image analysis | 8 |
| Failure handling | 7 |
| Total | 45 |

All 45 automated tests passed in the development
environment.

These results do not represent real-world detection
accuracy.

## Privacy Principles

- Local-first content processing
- No automatic upload of user photographs
- No unauthorized location tracking
- No facial identity recognition
- No modification of original photographs
- User approval before protective editing
- Synthetic data for development and testing
- Minimal exposure of sensitive information

OCR resources may require an initial network download.
Offline browser operation remains to be verified.

## Known Limitations

- OCR recognition may contain errors.
- Sensitive information detection is pattern-based.
- Initial OCR language support is English.
- Identity and phone patterns primarily target India.
- Confidence scores are heuristic.
- Bounding boxes are rectangular approximations.
- Metadata may be missing, inaccurate or manipulated.
- Capture timestamp timezone interpretation needs review.
- Browser compatibility requires further testing.
- Failure handling tests include mocked components.
- No findings does not guarantee that content is safe.
- The unified analyzer is not yet the complete shared
  integration contract response.

## Planned Features

- Advanced visual privacy detection
- MosaicGraph cumulative privacy intelligence
- Context-aware privacy risk scoring
- MosaicTime location and posting recommendations
- MosaicFix Smart Erase integration
- Natural image reconstruction
- Personalized privacy recommendations
- Browser extension integration
- Browser-local privacy memory
- Protective editing verification

Smart Erase is a planned feature and has not yet
been implemented by this engine.

## Integration References

- ../documentation/ARCHITECTURE.md
- ../documentation/INTEGRATION_CONTRACT.md
- ../CONTRIBUTING.md
- ../AI_DISCLOSURE.md

## AI Assistance

ChatGPT assisted with architecture planning, code
generation, test development and documentation.

## License

MIT License. See the repository root LICENSE file.
