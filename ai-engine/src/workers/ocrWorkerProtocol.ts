import type {
  NeuralOCRConfig
} from "../neuralOCR";

import type {
  OptimizedOCRResult
} from "../optimizedOCR";

export const OCR_WORKER_PROTOCOL_VERSION = 1;

export type OCRWorkerProfile =
  "quick" | "smart" | "deep";

export interface OCRWorkerScanRequest {

  type: "scan";
  requestId: string;
  image: ImageBitmap;
  config: NeuralOCRConfig;
  profile: OCRWorkerProfile;

}

export interface OCRWorkerCancelRequest {

  type: "cancel";
  requestId: string;

}

export interface OCRWorkerPingRequest {

  type: "ping";
  requestId: string;

}

export type OCRWorkerRequest =
  | OCRWorkerScanRequest
  | OCRWorkerCancelRequest
  | OCRWorkerPingRequest;

export interface OCRWorkerReadyResponse {

  type: "ready";
  protocolVersion: number;

}

export interface OCRWorkerProgressResponse {

  type: "progress";
  requestId: string;
  completed: number;
  total: number;
  angleDegrees: number;

}

export interface OCRWorkerResultResponse {

  type: "result";
  requestId: string;
  result: OptimizedOCRResult;

}

export interface OCRWorkerCancelledResponse {

  type: "cancelled";
  requestId: string;

}

export interface OCRWorkerErrorResponse {

  type: "error";
  requestId: string;
  code:
    | "INVALID_REQUEST"
    | "WORKER_BUSY"
    | "INITIALIZATION_FAILED"
    | "SCAN_FAILED"
    | "UNSUPPORTED_ENVIRONMENT";

  message: string;

}

export interface OCRWorkerPongResponse {

  type: "pong";
  requestId: string;

}

export type OCRWorkerResponse =
  | OCRWorkerReadyResponse
  | OCRWorkerProgressResponse
  | OCRWorkerResultResponse
  | OCRWorkerCancelledResponse
  | OCRWorkerErrorResponse
  | OCRWorkerPongResponse;
