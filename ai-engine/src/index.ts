// MosaicShield - MosaicVision
// Public AI engine entry point

export {
  analyzeImage
} from "./analyzer";

export type {
  ImageAnalysisInput,
  ImageAnalysisOutput
} from "./analyzer";

export {
  extractImageText
} from "./ocr";

export type {
  OCRImage,
  ImageDimensions
} from "./ocr";

export {
  extractImageMetadata
} from "./metadata";

export type {
  ImageMetadata
} from "./metadata";

export {
  detectSensitiveInformation,
  maskSensitiveValue
} from "./detector";

export {
  mapSensitiveRegions
} from "./regionMapper";

export type {
  SensitiveCategory,
  Severity,
  FindingSource,
  ProtectionAction,
  BoundingBox,
  PrivacyFinding,
  ContentItem,
  OCRWord,
  OCRResult,
  PrivacyGraphNode,
  PrivacyGraphEdge,
  AnalysisResult
} from "./types";
