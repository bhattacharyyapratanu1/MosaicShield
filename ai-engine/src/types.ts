
// MosaicShield - Shared AI Engine Types
// Integration Contract v0.1.0

export type SensitiveCategory =
  | "email"
  | "phone_number"
  | "student_id"
  | "identity_document"
  | "personal_name"
  | "address"
  | "institution"
  | "location_clue"
  | "gps_metadata"
  | "face"
  | "qr_code"
  | "barcode"
  | "financial_information"
  | "other";

export type Severity =
  | "low"
  | "moderate"
  | "high"
  | "critical";

export type FindingSource =
  | "ocr"
  | "metadata"
  | "computer_vision"
  | "caption"
  | "graph"
  | "user_input";

export type ProtectionAction =
  | "mask"
  | "blur"
  | "remove_metadata"
  | "rewrite_caption"
  | "delay_posting"
  | "review_manually";

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PrivacyFinding {
  finding_id: string;
  content_id: string;
  category: SensitiveCategory;
  display_value: string;
  confidence: number;
  severity: Severity;
  source: FindingSource;
  bounding_box: BoundingBox | null;
  explanation: string;
  recommended_actions: ProtectionAction[];
}

export interface ContentItem {
  content_id: string;
  content_type: "image" | "text";
  filename: string | null;
  mime_type: string | null;
  width: number | null;
  height: number | null;
  caption: string | null;
}

export interface OCRWord {
  text: string;
  confidence: number;
  bounding_box: BoundingBox;
}

export interface OCRResult {
  text: string;
  confidence: number;
  words: OCRWord[];
}

export interface PrivacyGraphNode {
  id: string;
  type: string;
  label: string;
}

export interface PrivacyGraphEdge {
  id: string;
  source: string;
  target: string;
  relationship:
    | "CONTAINS"
    | "REPEATS"
    | "ASSOCIATED_WITH"
    | "EXPOSES"
    | "RELATED_TO";
  confidence: number;
}

export interface AnalysisResult {
  schema_version: string;
  status: "success" | "partial" | "error";
  analysis_id: string;
  content_ids: string[];
  risk_score: number;
  severity: Severity;
  findings: PrivacyFinding[];
  relationships: PrivacyGraphEdge[];
  recommendations: string[];
  warnings: string[];
}
