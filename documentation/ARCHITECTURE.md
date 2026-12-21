# MosaicShield - Technical Architecture

## 1. Project Overview

MosaicShield is an AI-powered personal privacy copilot
designed to identify, explain and reduce unintentional
privacy exposure across digital platforms.

Unlike conventional privacy tools that primarily analyze
individual content, MosaicShield aims to identify cumulative
privacy risks arising from multiple pieces of user-shared
information.

The system combines artificial intelligence, computer vision,
graph-based analysis, contextual reasoning, protective image
editing and privacy-preserving local processing.

Project mission:

Share your life, not your privacy.

## 2. Architecture Status

This document describes the proposed architecture for the
Cosmo Hacks 2026 prototype.

Features, technologies and implementation decisions may
evolve during development.

Planned capabilities must not be represented as completed
until they have been implemented and tested.

## 3. Design Principles

- Privacy by design.
- Local-first data processing.
- Explicit user consent.
- Minimum unnecessary data collection.
- Modular and maintainable architecture.
- Explainable privacy recommendations.
- User-controlled protective modifications.
- Accessible and intuitive user experience.
- Transparent AI limitations.
- Low-cost and resource-efficient implementation.

## 4. High-Level System Architecture

```mermaid
flowchart TD
    A[User] --> B[MosaicShield Website]
    A --> C[MosaicGuard Browser Extension]

    B --> D[Local Processing Coordinator]
    C --> D

    D --> E[MosaicVision]
    E --> F[MosaicGraph]
    F --> G[MosaicContext]
    F --> H[MosaicTime]

    G --> I[Privacy Recommendation Engine]
    H --> I

    I --> J[MosaicFix]
    I --> K[User Review]

    J --> K
    K --> L[Protected Content Export]

    F <--> M[MosaicMemory]
    M <--> N[MosaicLocal]
    O[MosaicLearn] --> I
    K --> O
```

## 5. Core System Modules

### 5.1 MosaicVision

Purpose:
Detect potentially sensitive information in user-selected
images and text.

Planned capabilities:

- Optical character recognition.
- Email address detection.
- Phone number detection.
- Student identification information detection.
- Visible address and location clue detection.
- Image metadata extraction.
- Detection of faces without identity recognition.
- Detection of potentially sensitive background details.
- Confidence scoring for detected information.

Proposed technologies:

- Tesseract.js
- OpenCV
- ONNX Runtime Web
- Regular expressions
- Python and JavaScript

Primary responsibility:
Pratanu Bhattacharyya.

### 5.2 MosaicGraph

Purpose:
Identify cumulative privacy risks by connecting information
across multiple user-approved pieces of content.

Planned capabilities:

- Extract privacy-related entities.
- Identify repeated information.
- Construct relationships between detected entities.
- Analyze cumulative information exposure.
- Identify combinations of potentially sensitive clues.
- Generate explainable privacy risk assessments.

Example:

One photograph contains a student identification number.
Another photograph contains the same identification number
and an institutional location.

Individually, these photographs may expose limited information.
Together, they may reveal additional contextual information.

MosaicGraph identifies such relationships and communicates
the potential cumulative exposure to the user.

Primary responsibility:
Pratanu Bhattacharyya.

### 5.3 MosaicContext

Purpose:
Translate technical privacy findings into understandable
and actionable explanations.

Planned capabilities:

- Explain detected privacy risks.
- Describe potential consequences.
- Communicate detection uncertainty.
- Prioritize important warnings.
- Recommend appropriate protective actions.

The system must distinguish verified information from
inferred or uncertain information.

Primary responsibility:
Pratanu Bhattacharyya.

### 5.4 MosaicTime

Purpose:
Provide privacy-aware recommendations about when selected
content may be safer to publish.

Planned capabilities:

- Extract available photograph location metadata.
- Request current location only with explicit consent.
- Compare available location information.
- Identify possible real-time location exposure.
- Recommend delaying publication where appropriate.
- Communicate uncertainty when location information
  is unavailable or unreliable.

MosaicTime must not continuously track users or guarantee
that delayed publication eliminates privacy risks.

Primary responsibility:
Sagnik Mukherjee.

### 5.5 MosaicFix

Purpose:
Provide automated and user-controlled protective editing.

Planned capabilities:

- Blur sensitive text.
- Apply opaque masking to selected information.
- Blur faces without identifying individuals.
- Remove supported image metadata.
- Mask selected background details.
- Provide before-and-after previews.
- Export protected copies of original content.

Original user content must remain unchanged.

Protected images must be exported as flattened copies,
without retaining reversible masking layers.

Primary responsibility:
Sagnik Mukherjee.

### 5.6 MosaicGuard

Purpose:
Provide contextual privacy assistance through the website
and supported browser-based applications.

Planned capabilities:

- Floating privacy assistant.
- User-initiated content scanning.
- Contextual privacy warnings.
- One-click protective recommendations.
- Browser extension integration.
- User-controlled review before sharing.

The initial prototype will target supported desktop browser
environments using Chrome Manifest V3.

Native mobile application integration is a future
development possibility.

MosaicGuard will not attempt to bypass application security
restrictions or access private messages without permission.

Primary responsibilities:

- Pratanu Bhattacharyya: Extension and AI integration.
- Tanjoli Dutta: Interface and user interactions.

### 5.7 MosaicMemory

Purpose:
Maintain user-approved privacy history to support cumulative
privacy analysis.

Planned capabilities:

- Store approved privacy-related findings.
- Maintain relationships between selected content.
- Support user-controlled history management.
- Allow deletion and reset of stored information.
- Minimize storage of raw personal information.

Proposed storage:
IndexedDB.

Primary responsibility:
Sagnik Mukherjee.

### 5.8 MosaicLearn

Purpose:
Adapt privacy recommendations according to explicit user
preferences and approved feedback.

Planned capabilities:

- Personalized privacy preferences.
- Adjustable warning sensitivity.
- User-approved recommendation feedback.
- Reduced unnecessary interruptions.

The prototype will prioritize transparent preference-based
adaptation rather than uncontrolled behavioral profiling.

Primary responsibility:
Pratanu Bhattacharyya.

### 5.9 MosaicLocal

Purpose:
Provide privacy-preserving local processing and storage.

Planned capabilities:

- Browser-local processing where feasible.
- Secure handling of temporary information.
- User-controlled storage.
- Data deletion functionality.
- Explicit consent before external processing.
- Prevention of unnecessary data transmission.

Local storage alone does not guarantee complete security.
Appropriate access controls and threat mitigation must
be evaluated during implementation.

Primary responsibility:
Sagnik Mukherjee.

## 6. Frontend Architecture

The frontend provides the primary interaction layer between
users and MosaicShield's privacy intelligence.

Proposed technologies:

- React
- TypeScript
- Tailwind CSS
- Canvas API
- React Flow

Planned interface components:

- Landing page.
- Content upload interface.
- Privacy analysis interface.
- Floating privacy assistant.
- Privacy risk visualization.
- Interactive image editor.
- Before-and-after comparison.
- Privacy preference settings.
- History management interface.
- Protected content export.

The interface should prioritize accessibility, simplicity,
responsiveness and clear explanations.

Primary responsibility:
Tanjoli Dutta.

## 7. Backend Architecture

The backend provides supporting processing capabilities
where browser-local execution is insufficient.

Proposed technologies:

- Python
- FastAPI
- OpenCV
- Pydantic

Planned responsibilities:

- Input validation.
- Image processing.
- Metadata handling.
- Risk processing support.
- Location comparison.
- Error handling.
- Processing coordination.

Sensitive content should remain on the user's device
wherever technically feasible.

External backend processing must be explicitly disclosed
and authorized by the user.

Primary responsibility:
Sagnik Mukherjee.

## 8. Proposed API Architecture

The following endpoints are preliminary integration
contracts and may change during development.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/health | Service health check |
| POST | /api/v1/analyze | Analyze selected content |
| POST | /api/v1/risk | Evaluate privacy findings |
| POST | /api/v1/metadata | Inspect supported metadata |
| POST | /api/v1/protect | Apply approved protective edits |
| POST | /api/v1/location/compare | Compare consented location information |

Browser-local implementations may provide equivalent
functionality without transmitting content to a server.

All endpoints must validate inputs and return structured
responses with appropriate error information.

## 9. Privacy Risk Intelligence

The risk assessment engine will evaluate multiple factors:

- Sensitivity of detected information.
- Detection confidence.
- Repetition across selected content.
- Relationships between privacy-related entities.
- Potential location exposure.
- User-selected privacy preferences.

A preliminary normalized scoring model is:

    R = 100 * (w1*S + w2*C + w3*G + w4*L + w5*P)

Where:

- R = estimated privacy risk score.
- S = information sensitivity.
- C = detection confidence.
- G = cumulative graph exposure.
- L = location-related exposure.
- P = user preference sensitivity.
- w1 to w5 = configurable non-negative weights.

All component values are normalized between 0 and 1.

The sum of the weights must equal 1.

Proposed risk categories:

| Score | Category |
|---|---|
| 0-24 | Low |
| 25-49 | Moderate |
| 50-74 | High |
| 75-100 | Critical |

These thresholds are preliminary heuristics, not validated
probabilities of privacy harm.

The scoring model must be evaluated using representative
synthetic test cases.

A low score must never be presented as a guarantee
of complete privacy or anonymity.

## 10. Cumulative Privacy Graph

The graph represents privacy-related information through
nodes and relationships.

Proposed node types:

- Content item.
- Sensitive text.
- Identification information.
- Location clue.
- Metadata attribute.
- Repeated information.

Proposed relationship types:

- CONTAINS
- REPEATS
- ASSOCIATED_WITH
- EXPOSES
- RELATED_TO

The graph should prioritize explainable relationships
rather than unsupported identity or location assumptions.

The prototype will analyze user-selected or explicitly
approved content only.

## 11. Protective Optimization

MosaicShield aims to reduce privacy exposure while
preserving the usefulness and visual quality of content.

A proposed optimization objective is:

    Minimize: Residual Privacy Risk + lambda * Edit Cost

Where:

- Residual Privacy Risk represents estimated remaining
  exposure after applying protective modifications.
- Edit Cost represents the amount of content altered.
- lambda controls the trade-off between privacy protection
  and preservation of the original content.

Potential protective actions include:

- Masking sensitive text.
- Removing metadata.
- Blurring selected regions.
- Modifying captions.
- Recommending delayed publication.

The prototype may use a greedy or rule-based optimization
approach where exact mathematical optimization is
computationally impractical.

Users retain final control over all modifications.

## 12. Data Processing Workflow

1. The user selects content for analysis.
2. MosaicShield requests necessary permissions.
3. MosaicVision extracts privacy-related findings.
4. MosaicGraph analyzes cumulative relationships.
5. MosaicContext explains potential privacy consequences.
6. MosaicTime evaluates available location-related risks.
7. The recommendation engine prioritizes protective actions.
8. MosaicFix prepares approved protective modifications.
9. The user reviews the modified content.
10. A protected copy is exported.
11. Approved privacy findings may be stored locally.
12. Temporary processing information is cleared when
    no longer required.

## 13. Security and Privacy Architecture

Security requirements:

- Minimum necessary permissions.
- Explicit consent for location access.
- No unauthorized background surveillance.
- No facial identity recognition.
- No unnecessary retention of original photographs.
- No unauthorized collection of private messages.
- No hardcoded credentials.
- Input validation and file size limits.
- Secure handling of temporary processing information.
- User-controlled history deletion.
- HTTPS for external communications.
- Restricted browser extension permissions.
- Transparent disclosure of external processing.

Synthetic test data should be used whenever possible.

Security testing must evaluate realistic limitations
and potential misuse scenarios.

## 14. Browser Extension Architecture

Proposed extension components:

- Manifest V3 configuration.
- Background service worker.
- Content scripts.
- Extension popup.
- Floating privacy interface.
- Local processing modules.
- Permission management.
- Browser message-passing system.

Content scripts should activate only within supported
contexts and according to user permissions.

The extension must not automatically publish content
or modify user-selected content without approval.

## 15. Repository Structure

    MosaicShield/
    |-- ai-engine/
    |-- backend/
    |-- frontend/
    |-- extension/
    |-- tests/
    |-- documentation/
    |   |-- ARCHITECTURE.md
    |-- README.md
    |-- CONTRIBUTING.md
    |-- AI_DISCLOSURE.md
    |-- LICENSE
    |-- .gitignore

Additional files and subdirectories will be introduced
as implementation progresses.

## 16. Testing Architecture

Proposed testing tools:

- Pytest for Python components.
- Vitest for JavaScript and TypeScript components.
- Playwright for browser-based integration testing.

Testing categories:

- Unit testing.
- API testing.
- Integration testing.
- End-to-end testing.
- Privacy detection testing.
- False-positive and false-negative analysis.
- Image masking verification.
- Metadata removal verification.
- Security testing.
- Performance testing.
- Accessibility testing.
- Browser extension testing.

Testing should use documented and reproducible examples.

## 17. Deployment Strategy

The hackathon prototype will prioritize free or
low-cost deployment options.

Potential deployment environments:

- Local development environments.
- Static frontend hosting.
- Free-tier backend hosting where appropriate.
- Unpacked Chrome extension installation.

External hosting must not compromise the project's
privacy-first principles.

Publishing to commercial extension marketplaces is
not required for the initial prototype.

## 18. Team Responsibilities

| Member | Primary Responsibility |
|---|---|
| Pratanu Bhattacharyya | AI Engine and Integration |
| Sagnik Mukherjee | Backend and Privacy Processing |
| Tanjoli Dutta | Frontend and User Experience |

All members share responsibility for:

- Architecture decisions.
- Integration.
- Testing.
- Documentation.
- Privacy and security.
- Demonstration.
- Final submission.

## 19. Development Milestones

| Phase | Development Period |
|---|---|
| Core Foundation | 21-27 December 2026 |
| Privacy Intelligence | 28 December 2026 - 4 January 2027 |
| Advanced Features and Integration | 5-12 January 2027 |
| Testing and Final Submission | 13-18 January 2027 |

Detailed tasks and dependencies are maintained through
GitHub Issues and the MosaicShield Development Tracker.

## 20. Prototype Limitations

The initial prototype may have limitations involving:

- OCR accuracy under poor image conditions.
- Detection of ambiguous visual clues.
- Availability and reliability of location metadata.
- Browser compatibility.
- Cross-platform integration restrictions.
- Device processing performance.
- False-positive and false-negative detections.
- Limited evaluation datasets.
- Incomplete support for advanced media formats.

MosaicShield provides privacy assistance rather than
guaranteed anonymity or comprehensive protection.

## 21. Future Development

Potential future improvements include:

- Android share-menu integration.
- Expanded browser compatibility.
- Video privacy analysis.
- Multilingual sensitive information detection.
- Improved visual context recognition.
- Advanced privacy graph optimization.
- More efficient on-device AI models.
- Expanded accessibility support.
- Independent security and privacy evaluation.

These capabilities are future possibilities and are
not guaranteed hackathon deliverables.

## 22. Architecture Governance

Significant architectural changes should be discussed
with all three team members.

Contributors must update this document when major
implementation decisions change.

The final implementation should remain consistent with
MosaicShield's privacy-first mission.

Share your life, not your privacy.
