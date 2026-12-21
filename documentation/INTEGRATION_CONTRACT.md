# MosaicShield - Shared Integration Contract

Version: 0.1.0
Status: Proposed
Date: 21 December 2026

## 1. Purpose

This document defines the proposed shared technical
standards for communication between MosaicShield's
AI engine, backend, frontend and browser extension.

All three developers must agree on significant changes
to this contract before implementation.

## 2. Module Ownership

| Developer | Responsibility | Branch |
|---|---|---|
| Pratanu Bhattacharyya | AI and Integration | ai-engine |
| Sagnik Mukherjee | Backend | backend |
| Tanjoli Dutta | Frontend | frontend |

## 3. General Data Standards

- Data exchange format: JSON.
- Character encoding: UTF-8.
- JSON property naming: snake_case.
- Unique identifiers: UUID strings.
- Timestamps: ISO 8601 in UTC.
- Confidence values: 0.0 to 1.0.
- Estimated risk scores: 0 to 100.
- Image coordinates: normalized values from 0 to 1.
- Missing information: null.
- Empty collections: empty arrays.
- Boolean values: true or false.

Binary image uploads may use multipart/form-data.

## 4. Sensitive Information Categories

All modules should use the following category identifiers:

- email
- phone_number
- student_id
- identity_document
- personal_name
- address
- institution
- location_clue
- gps_metadata
- face
- qr_code
- barcode
- financial_information
- other

These are supported schema categories, not a claim
that all detection capabilities are implemented.

New categories require coordinated schema updates.

## 5. Content Object

Example:

```json
{
  "content_id": "550e8400-e29b-41d4-a716-446655440000",
  "content_type": "image",
  "filename": "synthetic_sample.jpg",
  "mime_type": "image/jpeg",
  "width": 1920,
  "height": 1080,
  "caption": null
}
```

Supported initial content types:

- image
- text

Video support is reserved for future development.

## 6. AI Finding Object

Example:

```json
{
  "finding_id": "550e8400-e29b-41d4-a716-446655440001",
  "content_id": "550e8400-e29b-41d4-a716-446655440000",
  "category": "student_id",
  "display_value": "STU-***-123",
  "confidence": 0.95,
  "severity": "high",
  "source": "ocr",
  "bounding_box": {
    "x": 0.25,
    "y": 0.30,
    "width": 0.20,
    "height": 0.08
  },
  "explanation": "A student identification number is visible.",
  "recommended_actions": [
    "mask"
  ]
}
```

All example values are fictional.

Raw sensitive values should remain within the local
processing context whenever possible.

Bounding boxes may be null for caption or metadata findings.

## 7. Bounding Box Standard

All image coordinates use normalized values.

The coordinate origin is the top-left corner of the image.

- x: horizontal starting position.
- y: vertical starting position.
- width: horizontal extent.
- height: vertical extent.

All values must be between 0 and 1.

The following conditions must be satisfied:

    x + width <= 1
    y + height <= 1

Conversion to image pixels:

    pixel_x = x * image_width
    pixel_y = y * image_height
    pixel_width = width * image_width
    pixel_height = height * image_height

Coordinates must reference the same orientation-corrected
image used for detection and editing.

The frontend must account for image scaling and letterboxing.

## 8. Detection Sources

Supported source identifiers:

- ocr
- metadata
- computer_vision
- caption
- graph
- user_input

## 9. Privacy Risk Categories

| Estimated Score | Severity |
|---|---|
| 0-24 | low |
| 25-49 | moderate |
| 50-74 | high |
| 75-100 | critical |

Risk scores should be integers.

Confidence represents detection certainty, not the
probability of actual privacy harm.

Risk thresholds are preliminary heuristics and must
be evaluated during development.

A low score does not guarantee privacy or anonymity.

## 10. Analysis Response

Example:

```json
{
  "schema_version": "0.1.0",
  "status": "success",
  "analysis_id": "550e8400-e29b-41d4-a716-446655440002",
  "content_ids": [
    "550e8400-e29b-41d4-a716-446655440000"
  ],
  "risk_score": 68,
  "severity": "high",
  "findings": [],
  "relationships": [],
  "recommendations": [],
  "warnings": []
}
```

Supported processing statuses:

- success
- partial
- error

Partial results must explain which processing
capabilities were unavailable.

## 11. Protective Actions

Supported action identifiers:

- mask
- blur
- remove_metadata
- rewrite_caption
- delay_posting
- review_manually

Protective actions must be approved by the user.

Masking should be preferred over blurring when reliable
redaction of sensitive text is required.

The original content must remain unchanged.

## 12. Protective Action Request

Example:

```json
{
  "content_id": "550e8400-e29b-41d4-a716-446655440000",
  "actions": [
    {
      "finding_id": "550e8400-e29b-41d4-a716-446655440001",
      "action": "mask",
      "bounding_box": {
        "x": 0.25,
        "y": 0.30,
        "width": 0.20,
        "height": 0.08
      }
    }
  ],
  "user_approved": true
}
```

The corresponding image must be available within the
authorized processing context.

A client-supplied approval flag is not a substitute
for a genuine user consent interaction.

Protected images must be exported as flattened copies.

## 13. Cumulative Privacy Graph

Example:

```json
{
  "nodes": [
    {
      "id": "content-001",
      "type": "content",
      "label": "Photograph 1"
    },
    {
      "id": "finding-001",
      "type": "sensitive_information",
      "label": "Student ID"
    }
  ],
  "edges": [
    {
      "id": "edge-001",
      "source": "content-001",
      "target": "finding-001",
      "relationship": "CONTAINS",
      "confidence": 0.95
    }
  ]
}
```

Graph node and edge identifiers may use local strings.

Supported relationship types:

- CONTAINS
- REPEATS
- ASSOCIATED_WITH
- EXPOSES
- RELATED_TO

Uncertain relationships must be clearly identified.

Graph labels should avoid exposing raw sensitive values.

## 14. Location Comparison

Example:

```json
{
  "location_available": true,
  "current_location_consent": true,
  "distance_meters": 120,
  "location_match": "nearby",
  "recommendation": "consider_delaying",
  "explanation": "Available location information suggests that the photograph may reveal your current vicinity."
}
```

Supported location match values:

- nearby
- distant
- unknown

Supported recommendation values:

- consider_delaying
- review_before_posting
- insufficient_information

Distance thresholds must account for location accuracy.

Location must not be fabricated when unavailable.

No continuous location tracking is permitted.

## 15. Proposed API Endpoints

Base path:

    /api/v1

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Service health |
| POST | /analyze | Content analysis |
| POST | /risk | Privacy risk evaluation |
| POST | /metadata | Metadata inspection |
| POST | /protect | Approved protective editing |
| POST | /location/compare | Location comparison |

Initial local backend address:

    http://127.0.0.1:8000

Initial frontend development address:

    http://localhost:5173

These are proposed development defaults.

Browser-local modules may implement equivalent functions
without transmitting content to a backend.

The team must agree on endpoint-specific request formats
and response types before integration.

## 16. Health Check Response

Example:

```json
{
  "status": "ok",
  "service": "mosaicshield-backend",
  "version": "0.1.0"
}
```

## 17. Error Response Standard

Example:

```json
{
  "schema_version": "0.1.0",
  "status": "error",
  "error": {
    "code": "INVALID_FILE_TYPE",
    "message": "The selected file type is not supported.",
    "details": null
  }
}
```

Suggested error codes:

- INVALID_INPUT
- INVALID_FILE_TYPE
- FILE_TOO_LARGE
- IMAGE_DECODE_FAILED
- ANALYSIS_FAILED
- PROCESSING_FAILED
- LOCATION_UNAVAILABLE
- CONSENT_REQUIRED
- UNSUPPORTED_FEATURE
- INTERNAL_ERROR

Suggested HTTP status codes:

- 200: Successful request.
- 400: Invalid request.
- 403: Permission or consent required.
- 413: File too large.
- 415: Unsupported media type.
- 422: Validation failure.
- 500: Internal processing failure.
- 503: Service unavailable.

Error messages must not expose credentials, private data
or internal stack traces.

## 18. Local Storage Standards

Proposed browser database:

    mosaicshield_local

Proposed object stores:

- privacy_findings
- privacy_graph
- preferences
- approved_history

Requirements:

- Store only necessary approved information.
- Avoid storing raw photographs by default.
- Avoid retaining raw sensitive text unnecessarily.
- Support history deletion.
- Support preference reset.
- Do not retain current location by default.
- Restrict access to the appropriate application context.

IndexedDB storage is not inherently encrypted.

## 19. Privacy Consent Standards

Consent must be specific to the requested operation.

Separate consent may be required for:

- Current location access.
- External image processing.
- Saving privacy history.
- Applying protective modifications.
- Browser extension permissions.

Consent must not be assumed from unrelated user actions.

Users must be able to decline optional processing.

## 20. Integration Testing Requirements

Before merging integration-dependent functionality:

- Validate shared JSON schemas.
- Verify confidence values.
- Verify risk score ranges.
- Verify image coordinate conversion.
- Verify metadata removal.
- Verify protective masking.
- Verify error handling.
- Verify consent requirements.
- Verify local storage deletion.
- Test communication between all relevant modules.

Use synthetic or appropriately consented test data.

## 21. Change Management

Any breaking change to this contract must be discussed
with all three developers.

Update the schema version when necessary.

Document changes through GitHub pull requests.

Do not independently change shared field names,
coordinate formats or API response structures.

## 22. Implementation Status

This document defines proposed integration standards.

It does not establish that any described endpoint,
algorithm or feature has already been implemented.

The contract will be refined through implementation,
testing and team agreement.

MosaicShield

Share your life, not your privacy.
