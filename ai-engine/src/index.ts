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

// Local AI face detection

export {
  initializeFaceDetector,
  detectFaces,
  disposeFaceDetector
} from "./faceDetector";

export type {
  FaceDetectorConfig
} from "./faceDetector";

export {
  detectFacesMultiScale,
  calculateIoU,
  calculateContainment,
  removeDuplicateFaces
} from "./multiScaleFaceDetector";

// Sensitive surroundings detection

export {
  detectSensitiveSurroundings
} from "./surroundingsDetector";

export {
  mapSurroundingsRegions
} from "./regionMapper";

export {
  analyzeImageAdvanced
} from "./advancedAnalyzer";

export type {
  AdvancedImageAnalysisOptions
} from "./advancedAnalyzer";

export {
  OCRWorkerClient
} from "./workers/ocrWorkerClient";

export type {
  OCRWorkerClientOptions
} from "./workers/ocrWorkerClient";

export type {
  NeuralOCRConfig
} from "./neuralOCR";

export type {
  OptimizedOCRResult,
  OptimizedOCROptions
} from "./optimizedOCR";

export {
  SCAN_PROFILES,
  DEFAULT_SCAN_PROFILE,
  getScanProfile,
  calculateScanDimensions
} from "./scanProfiles";

export type {
  ScanProfile,
  ScanProfileName,
  ScanDimensions
} from "./scanProfiles";

export {
  mapNeuralRegions
} from "./neuralRegionMapper";

export {
  combineOCRFindings,
  calculateFindingIoU
} from "./findingDeduplicator";


export {
  buildProtectiveRegions
} from "./protectiveRegions";

export type {
  ProtectiveRegion
} from "./protectiveRegions";
