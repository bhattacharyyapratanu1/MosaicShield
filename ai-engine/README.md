# MosaicVision - AI Privacy Analysis Engine

Part of the MosaicShield Personal AI Privacy Copilot.

**Share your life, not your privacy.**

## Overview

MosaicVision is a local-first AI privacy analysis engine
designed to identify potentially sensitive information
in photographs, image metadata and social media captions.

It combines optical character recognition, computer vision,
pattern-based detection, spatial intelligence and structured
privacy findings to support informed sharing decisions and
future protective editing.

## Development Status

- Version: 0.1.0
- Branch: ai-engine
- Development Lead: Pratanu Bhattacharyya
- Event: Cosmo Hacks 2026
- Status: Advanced functional development prototype
- Last verified: December 23, 2026

## Implemented Capabilities

### 1. Sensitive Information Detection

- Email address detection
- Indian mobile number detection
- Possible PAN and Aadhaar number detection
- Student identity number detection
- Natural-language student ID detection
- Masked sensitive values
- Structured privacy findings
- Social media caption analysis
- Normalized image coordinates
- Independent analysis stages and failure recovery

### 2. Sensitive Surroundings Intelligence

- Educational institution name detection
- School and college signboard recognition through OCR
- Indian vehicle registration text detection
- Bharat Series registration text detection
- Road and street name detection
- Labelled house and building number detection
- Postal PIN code detection
- Registered business name detection
- Context-aware filtering of generic phrases
- Sensitive surroundings region localization

These capabilities are primarily OCR and pattern-based.
They do not establish the exact geographic location of
an image.

### 3. Advanced Neural OCR

- PaddleOCR-based neural text detection and recognition
- ONNX Runtime Web inference
- Browser-local image processing
- Custom OpenCV text-region extraction
- Spatial reconstruction of fragmented text
- Multi-angle image scanning
- Rotation-aware coordinate restoration
- Polygon-based text localization
- Normalized bounding boxes
- Exact and conservative fuzzy duplicate removal
- Bounded image resizing
- Configurable scanning profiles
- Progress reporting and cancellation

The advanced neural OCR pipeline is currently verified
through a dedicated browser benchmark interface.

Integration into the main unified image analyzer is
the next development milestone.

### 4. OCR Scan Profiles

| Profile | Rotation Angles | Intended Use |
| --- | --- | --- |
| Quick | 0 | Fast initial inspection |
| Smart | 0, -30, 30 | General privacy inspection |
| Deep | 0, -30, 30, -90, 90, 180 | Difficult and rotated text |

Scanning profiles apply image dimension and pixel limits
to reduce unnecessary memory and processing overhead.

No scanning profile guarantees complete text detection.

### 5. Dedicated OCR Web Worker

- Dedicated background OCR execution
- OffscreenCanvas image processing
- Transferable ImageBitmap input
- Versioned worker communication protocol
- Worker initialization handshake
- Structured progress messages
- Worker reuse between successful scans
- Scan cancellation
- Worker termination and recovery
- Initialization and scan timeouts
- Concurrent scan protection
- Resource cleanup
- Structured error handling

The dedicated worker is intended to improve interface
responsiveness during computationally intensive OCR.

### 6. QR Code and Barcode Intelligence

- QR code detection using jsQR
- Barcode detection using ZXing
- QR code region localization
- Data Matrix region localization
- PDF417 region localization
- Hidden decoded payloads
- Normalized privacy regions
- Manual review recommendations

Supported barcode formats include:

- Code 128
- Code 39
- EAN-13
- EAN-8
- UPC-A
- UPC-E
- ITF
- Data Matrix
- PDF417

Not every supported format has received equivalent
real-world validation.

### 7. Face Privacy Detection

- MediaPipe BlazeFace face detection
- Browser-local model inference
- Multi-scale image scanning
- Overlapping image tiles
- Intersection over Union duplicate removal
- Containment-based duplicate removal
- Normalized face bounding boxes
- Blur and mask recommendations

Face detection does not identify individuals or perform
facial identity recognition.

### 8. Image Metadata Intelligence

- EXIF metadata extraction
- Embedded GPS exposure detection
- Camera manufacturer and model extraction
- Capture timestamp extraction
- Metadata removal recommendations
- Missing and invalid metadata handling

Embedded GPS information is not proof of a user's
current physical location.

### 9. Unified Image Analysis

The existing unified analyzer combines:

- Traditional OCR
- Sensitive information detection
- Sensitive surroundings detection
- Image metadata analysis
- Caption analysis
- Optional QR code detection
- Optional barcode detection
- Optional multi-scale face detection
- Structured privacy findings
- Partial analysis and failure recovery

The advanced neural OCR worker is currently a separate
validated subsystem awaiting unified integration.

## Architecture

    Input Image and Optional Caption
                  |
                  v
         MosaicVision Engine
                  |
        +---------+----------+
        |         |          |
        v         v          v
       OCR     Metadata   Computer Vision
        |         |          |
        v         v          v
     Sensitive   GPS      Face, QR and
     Text and  Exposure   Barcode Detection
     Surroundings
        |         |          |
        +---------+----------+
                  |
                  v
       Structured Privacy Findings
                  |
                  v
       Future Privacy Risk Intelligence
                  |
                  v
       User-Approved Protective Actions

The advanced OCR subsystem follows this pipeline:

    ImageBitmap
        |
        v
    Dedicated OCR Web Worker
        |
        v
    Bounded Image Preparation
        |
        v
    Multi-Angle Neural OCR
        |
        v
    Custom OpenCV Text Extraction
        |
        v
    Spatial Text Reconstruction
        |
        v
    Polygon Coordinate Restoration
        |
        v
    Intelligent Duplicate Removal
        |
        v
    Structured OCR Regions

## Technology Stack

| Technology | Purpose |
| --- | --- |
| TypeScript | Core engine development |
| Node.js | Development environment |
| Tesseract.js | Traditional OCR |
| Guten OCR | Neural OCR orchestration |
| PaddleOCR models | Text detection and recognition |
| ONNX Runtime Web | Browser model inference |
| OpenCV.js | Image processing and text-region extraction |
| MediaPipe Tasks Vision | Face detection |
| Exifr | Image metadata extraction |
| jsQR | QR code detection |
| ZXing | Barcode detection |
| Web Workers | Background OCR execution |
| OffscreenCanvas | Worker-side image processing |
| Vite | Browser development interface |
| Vitest | Automated testing |
| Sharp | Synthetic test image generation |
| QRCode | Synthetic QR test generation |
| bwip-js | Synthetic barcode test generation |

## Installation

The verified development environment uses:

- Windows
- Node.js 26.15.1
- npm 11.21.3
- Chrome
- Visual Studio Code

From the ai-engine directory:

```bash
npm ci
```

The package postinstall command automatically checks
and repairs the legacy js-clipper source encoding
when necessary.

Manual verification:

```bash
npm run repair:dependencies
```

Expected output after successful repair:

    [MosaicShield] js-clipper encoding is already valid UTF-8.

The repair script is designed to be repeatable.

Automatic execution requires npm lifecycle scripts
to be enabled. Do not approve unrelated dependency
installation scripts without reviewing them.

Windows clean installation has been verified.
Linux and macOS installation remain to be tested.

## Local Face Model Setup

The face model is not committed to the repository.

Run these PowerShell commands from the ai-engine directory:

```powershell
New-Item -ItemType Directory -Force -Path ".\models"

Invoke-WebRequest -Uri "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite" -OutFile ".\models\blaze_face_short_range.tflite"

Get-FileHash ".\models\blaze_face_short_range.tflite" -Algorithm SHA256
```

Expected SHA256 for the tested model:

    B4578F35940BF5A1A655214A1CCE5CAB13EBA73C1297CD78E1A04C2380B0152F

If the downloaded model has a different checksum,
review the model version before proceeding.

Model redistribution licensing requires verification.

## Development Server

```bash
npm run dev
```

Unified image analysis interface:

http://127.0.0.1:5173/browser-demo/

Advanced OCR benchmark:

http://127.0.0.1:5173/browser-demo/ocr-benchmark.html

These interfaces are temporary technical development
tools and are not the final MosaicShield frontend.

Use synthetic or appropriately licensed test images.

## Basic Engine Usage

```typescript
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
```

Optional pixel data enables QR and barcode analysis.
Optional face detection configuration enables face
privacy analysis.

Image dimensions, pixel data and canvas contents must
refer to the same orientation-corrected image.

This example does not enable the separate advanced
neural OCR worker.

## Advanced Unified Image Analysis

The advanced analyzer combines traditional image analysis
with dedicated-worker neural OCR.

Implemented capabilities include:

- Traditional OCR and neural OCR integration
- Multi-angle neural text recognition
- Component-aware sensitive text localization
- Sensitive text character-span matching
- Polygon-based coordinate restoration
- Preservation of alternative OCR readings
- Cross-engine OCR finding deduplication
- Protective region grouping
- Scan profiles, progress reporting and cancellation
- Masked sensitive values
- Partial-result handling and manual review recommendations

### Component-Aware Localization

Recognized text regions preserve their original spatial
components where available.

Sensitive text matches retain their character offsets,
allowing the engine to identify the relevant components
instead of automatically selecting the entire text region.

Component coordinates are restored after rotated OCR scans.

If component localization is unavailable or invalid,
the engine falls back to the validated parent region.

If no valid bounding region exists, the finding remains
available for manual review.

This approach improves localization precision without
intentionally discarding detected privacy findings.

### Alternative OCR Reading Preservation

Privacy findings are extracted before neural OCR text
region deduplication.

This allows sensitive information from alternative OCR
readings to remain available even when similar recognized
text regions are consolidated.

Traditional and neural OCR findings are subsequently
combined using category, context and spatial overlap.

Spatial matching remains heuristic and may consolidate
distinct overlapping findings.

### Protective Region Grouping

The engine separates individual privacy findings from
regions proposed for protective editing.

Overlapping OCR findings may be grouped into a single
protective region while preserving their finding IDs.

Protective regions include:

- Region ID
- Content ID
- Sensitive information category
- Normalized bounding box
- Associated finding IDs
- Confidence
- Recommended protective actions

Protective region generation does not modify images.

All protective edits require explicit user approval.

### Advanced Engine Usage

```typescript
import {
  analyzeImageAdvanced,
  OCRWorkerClient,
  buildProtectiveRegions
} from "./src/index";

const client = new OCRWorkerClient();
const controller = new AbortController();

try {
  const result = await analyzeImageAdvanced(
    {
      content_id: crypto.randomUUID(),
      image: imageFile,
      dimensions: {
        width: canvas.width,
        height: canvas.height
      },
      caption: "Optional social media caption",
      pixels: canvas.getContext("2d")!
        .getImageData(
          0,
          0,
          canvas.width,
          canvas.height
        ).data,
      faceDetection: {
        canvas,
        config: {
          wasmPath:
            "/node_modules/@mediapipe/tasks-vision/wasm",
          modelPath:
            "/models/blaze_face_short_range.tflite"
        }
      }
    },
    {
      client,
      canvas,
      config: {
        wasmPath: "/node_modules/onnxruntime-web/dist/",
        detectionPath:
          "/models/ch_PP-OCRv4_det_infer.onnx",
        recognitionPath:
          "/models/ch_PP-OCRv4_rec_infer.onnx",
        dictionaryPath:
          "/models/ppocr_keys_v1.txt"
      },
      profile: "smart",
      signal: controller.signal,
      timeoutMs: 180000
    }
  );

  const protectiveRegions =
    buildProtectiveRegions(result.findings);

} finally {
  client.dispose();
}
```

This example assumes a valid orientation-corrected canvas,
a supported browser environment and locally available
model assets.

Asset paths are development examples and must be
configured for the actual deployment environment.

Applications may reuse the worker across scans and
dispose of it when no longer required.

Cancellation of the traditional analysis stage may not
be immediate.

## Project Structure

    ai-engine/
    |-- src/
    |   |-- index.ts
    |   |-- types.ts
    |   |-- analyzer.ts
    |   |-- advancedAnalyzer.ts
    |   |-- sensitiveMatch.ts
    |   |-- neuralRegionMapper.ts
    |   |-- componentGeometry.ts
    |   |-- componentLocalizer.ts
    |   |-- findingDeduplicator.ts
    |   |-- protectiveRegions.ts
    |   |-- detector.ts
    |   |-- patterns.ts
    |   |-- ocr.ts
    |   |-- metadata.ts
    |   |-- regionMapper.ts
    |   |-- surroundingsPatterns.ts
    |   |-- surroundingsDetector.ts
    |   |-- surroundingsContext.ts
    |   |-- qrDetector.ts
    |   |-- barcodeDetector.ts
    |   |-- barcodeLocalizer.ts
    |   |-- faceDetector.ts
    |   |-- multiScaleFaceDetector.ts
    |   |-- neuralOCR.ts
    |   |-- multiAngleOCR.ts
    |   |-- optimizedOCR.ts
    |   |-- spatialText.ts
    |   |-- polygonGeometry.ts
    |   |-- rotationGeometry.ts
    |   |-- rotatedImage.ts
    |   |-- textSimilarity.ts
    |   |-- textRegionDeduplicator.ts
    |   |-- scanProfiles.ts
    |   |-- scanImage.ts
    |   |-- canvasEnvironment.ts
    |   |-- ocrBackend/
    |   |-- workers/
    |-- browser-demo/
    |-- scripts/
    |   |-- repair-dependencies.mjs
    |-- tests/
    |-- models/ (local, not committed)
    |-- package.json
    |-- package-lock.json
    |-- tsconfig.json
    |-- README.md

## Automated Verification

```bash
npm run typecheck
npm test
```

### Latest Verified Results

Date: December 24, 2026

| Metric | Result |
| --- | --- |
| Automated tests | 830 passed |
| Test files | 50 passed |
| Failed tests | 0 |
| TypeScript errors | 0 |
| Latest full test execution | 4.96 seconds |
| Clean dependency installation | Passed (Dec 23) |
| Automatic dependency repair | Passed (Dec 23) |
| npm audit reported vulnerabilities | 0 (Dec 23) |

Automated tests include both real processing and mocked
components. Passing tests do not establish universal
real-world detection accuracy or complete security.

### Development Milestones

| Milestone | Automated Tests Passed |
| --- | ---: |
| Initial privacy analysis engine | 45 |
| QR and barcode intelligence | 98 |
| Multi-scale face detection | 150 |
| Sensitive surroundings intelligence | 238 |
| Advanced OCR and custom backend | 474 |
| Polygon geometry and OCR refinement | 568 |
| Dedicated OCR worker and recovery | 632 |
| Advanced unified analyzer | 708 |
| Component-aware localization | 796 |
| Localization and OCR preservation regression | 830 |

## Browser Verification

The advanced OCR worker was tested on a public school
entrance photograph with dimensions of 739 x 415 pixels.

| Profile | Processing Time | Retained Regions |
| --- | ---: | ---: |
| Quick | 5.86 seconds | 4 |
| Smart | 5.94 seconds | 6 |
| Deep | 13.03 seconds | 8 |

These are individual development benchmark observations,
not controlled performance averages.

Additional verification included:

- Worker cancellation and successful restart
- Warm-scan interface responsiveness
- Multi-angle text coordinate restoration
- Polygon preservation
- Duplicate OCR region removal
- Successful browser operation after clean installation

The final Quick Scan smoke test completed in 6.88 seconds
with four retained text regions and no duplicates.

Cold-start main-thread delays remain an optimization
opportunity.

### Unified Analyzer Browser Verification

Date: December 24, 2026

The unified image analyzer was tested on a public school
entrance photograph containing institution signage,
complex surroundings and a visible human face.

| Profile | Processing Time | Findings | Protective Regions |
| --- | ---: | ---: | ---: |
| Quick | 28.28 seconds | 2 | 2 |
| Smart | 54.80 seconds | 4 | 3 |

Both scans returned partial status because image
resolution was reduced during neural OCR processing.

Observed results:

- One visible face was detected.
- Institution signage on the lower gate was detected.
- Overlapping institution findings were grouped.
- Masked findings and normalized coordinates were returned.
- Curved entrance signage was not successfully localized.
- Complete Hindi and Bengali text recognition was not achieved.

An additional Smart Scan took approximately 128.46 seconds.

These are individual observations rather than controlled
performance benchmarks.

Multiple findings may represent alternative readings of
the same sensitive information.

Large-image processing speed, curved text recognition
and multilingual coverage remain improvement priorities.

### Polygon Localization Experiment

For one detected institution name, polygon-based coordinate
restoration reduced the bounding rectangle from approximately
23.67 percent to 5.58 percent of the image area.

This represents approximately 76.4 percent less bounding
rectangle area for that specific detection.

It does not establish general localization accuracy.

### Barcode Localization Verification

Synthetic test images achieved:

- Data Matrix dark-pixel coverage: 100 percent
- PDF417 dark-pixel coverage: 100 percent

These measurements apply only to the tested synthetic
barcode samples.

## Privacy and Security Principles

- Local-first content processing
- No automatic upload of user photographs
- No unauthorized location tracking
- No facial identity recognition
- No automatic social media posting
- No modification of original photographs
- User approval before protective editing
- Masked sensitive values in privacy findings
- Minimal retention of sensitive information
- No private test photographs in the public repository
- No committed secrets or location histories

The advanced OCR diagnostic interface exposes recognized
text for development purposes. It must not be used to
publish or retain private OCR content.

### Preliminary Network Verification

During one Deep Scan browser network inspection:

- Total observed requests: 34
- Local development requests: 33
- Embedded data resource: 1
- Observed external server requests: 0
- Observed POST requests: 0

These observations support the local-first design of the
tested OCR workflow.

They are not a comprehensive security audit and do not
establish fully offline or production deployment behavior.

Initial dependency and model acquisition may require
network access.

## Known Limitations

- OCR may miss or incorrectly recognize text.
- Exact student ID recognition remains imperfect.
- Hindi, Bengali and other multilingual recognition
  require further development and validation.
- Sensitive information detection remains partly heuristic.
- Vehicle registration detection is currently text-based.
- Geographic location cannot reliably be inferred from
  every photograph.
- Confidence scores are not calibrated risk probabilities.
- Polygon and bounding box localization may be imperfect.
- Similar OCR text regions may be incorrectly merged.
- Recognition grouping may combine unrelated text regions.
- QR and barcode detectors currently return limited results
  per image.
- Linear barcodes require manual region selection.
- Small or obscured faces may be missed.
- Metadata may be missing, inaccurate or manipulated.
- Capture timestamp timezone interpretation needs review.
- Cold-start worker responsiveness needs optimization.
- Production model packaging remains unverified.
- Fully offline operation remains unverified.
- Third-party model redistribution licensing requires review.
- Large-image unified analysis may take considerable time.
- Curved and distant signage may remain undetected.
- Component localization cannot isolate text within an
  indivisible OCR component.
- Spatial finding deduplication may merge distinct
  overlapping information.
- Protective region grouping remains heuristic.
- The unified analyzer does not yet implement the complete
  shared integration contract.
- No findings does not guarantee that content is safe.

## Upcoming Development

### Immediate Priorities

- Improve unified analysis performance and detection coverage.
- Improve curved and multilingual text recognition.
- Expand real-world privacy detection verification.
- Implement the complete shared analysis response contract.
- Validate integration with the production frontend.

### MosaicGraph

- Cumulative privacy exposure analysis
- Repeated sensitive information detection
- Privacy relationship graph
- Context-aware risk scoring
- Cross-content privacy intelligence

### MosaicTime

- Consent-based current location comparison
- Image location clue analysis
- Location uncertainty handling
- Context-aware posting recommendations

### MosaicFix

- Protective image editing integration
- Smart Erase and natural image reconstruction
- Blur and secure masking
- User-approved protective actions
- Post-edit privacy verification

### Video Privacy Intelligence

- Browser-local video frame analysis
- Timestamped privacy findings
- Repeated finding deduplication
- Temporal region tracking where feasible
- Video scan progress and cancellation
- Privacy-aware video editing integration
- Explicit analysis coverage and limitations

Video privacy analysis is planned under GitHub issue #42.
It is not yet implemented.

### MosaicGuard and MosaicMemory

- Browser extension integration
- Floating privacy assistant
- User-controlled privacy history
- Personalized privacy recommendations
- Local-first privacy memory integration

## Integration References

- [Architecture](../documentation/ARCHITECTURE.md)
- [Integration Contract](../documentation/INTEGRATION_CONTRACT.md)
- [Contributing Guidelines](../CONTRIBUTING.md)
- [AI Disclosure](../AI_DISCLOSURE.md)
- [Video Privacy Feature - Issue 42](https://github.com/bhattacharyyapratanu1/MosaicShield/issues/42)

## AI Assistance

ChatGPT assisted with architecture planning, code generation,
debugging, test development, technical documentation and
development guidance.

Implementation and verification are conducted within the
MosaicShield development workflow.

## License

MIT License. See the repository root LICENSE file.

Third-party dependencies and model assets retain their
respective licenses and usage conditions.

## Adaptive OCR and Performance Profiling

Implemented on 24 December 2026.

### Performance Architecture

MosaicVision now includes stage-level performance profiling
and adaptive traditional OCR resolution management.

The performance profiler measures:

- Traditional OCR processing
- OCR worker initialization
- OCR recognition
- OCR result normalization
- OCR worker cleanup
- Sensitive text mapping
- Surroundings analysis
- Metadata extraction
- Caption analysis
- QR code detection
- Barcode detection
- Face detection
- Neural OCR processing
- Finding consolidation

Nested OCR timings are included within the parent traditional
OCR duration and must not be added to it again.

Performance reports contain timing and execution status
without storing recognized sensitive text.

### Adaptive Traditional OCR

Traditional OCR now uses bounded image dimensions based on
the selected scan profile.

| Profile | Maximum dimension | Maximum pixels |
| --- | ---: | ---: |
| Quick | 1600 | 2000000 |
| Smart | 2400 | 4000000 |
| Deep | 2400 | 3000000 |

The implementation:

- Preserves the original image.
- Maintains the image aspect ratio.
- Avoids unnecessary image upscaling.
- Preserves normalized bounding box coordinates.
- Releases temporary processing canvases.
- Retains original image metadata analysis.
- Reports potential small-text detection limitations.

### Browser Performance Benchmarks

Reference image resolution: 4096 x 2304.

Observed Quick mode results:

| Configuration | Processing time |
| --- | ---: |
| Previous implementation | 29303 ms |
| Adaptive OCR first run | 10660 ms |
| Adaptive OCR warm run | 9414 ms |
| Adaptive OCR latest run | 10091 ms |

Best observed processing time reduction: 67.87 percent.

Best observed speedup: approximately 3.11 times.

Smart mode processing time decreased from 37424 ms
to 26332 ms in the recorded comparison.

These are development measurements from a limited
number of browser runs, not guaranteed production
performance or general accuracy benchmarks.

### Verification

- TypeScript compilation passed.
- 55 automated test files passed.
- 928 automated tests passed.
- Original scan profile configuration restored
  after full-resolution reference benchmarking.

### Known Limitations

- Reduced resolution may miss small or distant text.
- Neural OCR remains a significant processing bottleneck.
- Nearby text columns may be incorrectly grouped.
- Some protective bounding boxes cover unrelated text.
- Duplicate findings may remain across OCR engines.
- Exact identifier recognition is not guaranteed.
- Detection success does not guarantee complete privacy protection.

Further development will address spatial grouping,
protective region precision, finding consolidation,
and neural OCR performance.

## Intelligent OCR Spatial Grouping

- Corrects cross-column text grouping in neural OCR through a version-checked and hash-verified dependency repair.
- Separates unrelated traditional OCR words using normalized geometry, vertical overlap, horizontal distance and image aspect ratio.
- Preserves uncertain findings for manual review without generating unsafe automatic protection regions.
- Reconciles corrected and original OCR findings using occurrence-level matching.
- Synthetic Quick-mode benchmark reduced the school-name bounding box width from 68.56% to 17.94% of image width, a relative reduction of approximately 73.84%.
- Benchmark processing time: 7066 ms, with 14 findings and 13 protective regions.
- Estimated synthetic detection coverage: 8 of 9 sensitive targets.
- Known limitations: small text may be missed, duplicate OCR findings remain possible, and uncertain regions require manual review.
- Clean dependency installation verified successfully.
- Automated regression testing: 974 passing tests across 59 test files.

## MosaicVision Video Privacy Intelligence

MosaicVision supports browser-local privacy analysis of short videos using sampled frames and the existing image intelligence pipeline.

### Supported Video Inputs

| Property | Current limit |
| --- | --- |
| Formats | MP4 and WebM |
| Maximum duration | 30 seconds |
| Maximum file size | 50 MiB |
| Maximum sampled frames | 30 |
| Maximum processing frame dimension | 1280 pixels |
| Maximum processing frame pixels | 1000000 |

### Video Scan Profiles

| Profile | Target sampling interval |
| --- | --- |
| Quick | 3 seconds |
| Smart | 2 seconds |
| Deep | 1 second |

Quick is the default video scan profile.
Actual sampling intervals are adjusted according to video duration and frame limits.

### Implemented Capabilities

- Browser-local video metadata extraction and validation.
- Bounded video frame extraction.
- Traditional and neural OCR analysis.
- Sensitive surroundings detection.
- Face candidate detection and geometric verification.
- QR code and barcode detection.
- Timestamped privacy findings.
- Normalized protective bounding boxes.
- Temporal privacy summaries.
- Progress reporting and cancellation.
- Preservation of completed findings after cancellation.
- Recovery and subsequent analysis after cancellation.
- Masked sensitive values in privacy reports.
- Generic unexpected-error reporting.
- Temporary video and canvas resource cleanup.
- Public video analysis API through src/index.ts.

### Intelligent Finding Consolidation

Overlapping OCR findings are consolidated using category, source, masked display value, spatial overlap and compatible bounding box geometry.

Consolidation preserves the highest observed confidence, combined recommended actions and protective region coverage.

Unlocalized findings and spatially distinct observations remain available for manual review.

On the synthetic Deep-mode video benchmark, total findings decreased from 100 to 31 while retaining all 23 expected sampled text observations.

The remaining eight face candidates were false positives requiring manual review.

### Face Candidate Verification

Face candidates are evaluated using model confidence and facial keypoint geometry.

- Supported candidates recommend blur, mask and manual review.
- Uncertain candidates are labelled as possible faces.
- Inconsistent candidates are labelled as unverified.
- Uncertain and unverified candidates recommend manual review only.
- No facial identity recognition is performed.

Verification thresholds are provisional heuristics rather than calibrated probabilities.

### Browser Verification

| Verification | Result |
| --- | --- |
| WebM Quick extraction | 4 of 4 frames |
| WebM Smart extraction | 6 of 6 frames |
| WebM Deep extraction | 12 of 12 frames |
| WebM Quick analysis | Passed |
| WebM Smart analysis | Passed |
| WebM Deep analysis | Passed |
| MP4 Quick analysis | Passed |
| Early cancellation | Passed |
| Cancellation with completed findings | Passed |
| Recovery after cancellation | Passed |

### Engineering Labs

Run npm run dev from the ai-engine directory.

- /browser-demo/video-ai.html - Video privacy analysis.
- /browser-demo/video-test.html - Video frame extraction.
- /browser-demo/generate-video.html - Synthetic video generation.
- /browser-demo/face-test.html - Face detection and verification.

### Known Limitations

- Sampled frames do not provide complete video coverage.
- Sensitive information between samples may be missed.
- Audio and embedded video location metadata are not analyzed.
- Temporal summaries do not establish continuous exposure or identity.
- Face false positives and missed detections remain possible.
- OCR accuracy depends on language, resolution and image quality.
- Processing time varies significantly across devices and scan profiles.
- Video redaction, tracking and protected video export are not implemented in this module.
- Production deployment and broader browser compatibility require further validation.
- Detection results do not guarantee complete privacy protection.

### Phase 1 AI Engine Verification - 26 December 2026

- TypeScript compilation: passed.
- Video engineering lab compilation: passed.
- Automated test files: 70 passed.
- Automated tests: 1287 passed.
- Failed automated tests: 0.
- Recorded regression execution time: 10.39 seconds.

These results describe the current development test suite and limited synthetic browser benchmarks, not universal detection accuracy.
