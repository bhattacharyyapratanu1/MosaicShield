import type { TemporalPrivacySummary } from "./temporalFindings";

import type { PrivacyFinding } from "../types";
import type { ScanProfileName } from "../scanProfiles";

export type VideoMimeType = "video/mp4" | "video/webm";

export type VideoAnalysisStatus = "success" | "partial" | "error" | "cancelled";

export interface VideoMetadata {
  duration_ms: number;
  width: number;
  height: number;
  mime_type: VideoMimeType;
  size_bytes: number;
}

export interface VideoScanOptions {
  profile?: ScanProfileName;
  signal?: AbortSignal;
  onProgress?: (progress: VideoAnalysisProgress) => void;
}

export interface VideoAnalysisProgress {
  stage: "validation" | "metadata" | "sampling" | "analysis" | "consolidation" | "complete";
  completed_frames: number;
  total_frames: number;
  progress: number;
}

export interface VideoFrameFinding extends PrivacyFinding {
  timestamp_ms: number;
  frame_index: number;
}

export interface VideoFrameResult {
  frame_index: number;
  timestamp_ms: number;
  status: "success" | "partial" | "error";
  findings: VideoFrameFinding[];
  warnings: string[];
}

export interface VideoCoverage {
  strategy: "sampled_frames";
  planned_frames: number;
  analyzed_frames: number;
  successful_frames: number;
  analyzed_timestamps_ms: number[];
  full_video_scanned: false;
  audio_analyzed: false;
}

export interface VideoAnalysisResult {
  temporal_summaries: TemporalPrivacySummary[];
  content_id: string;
  status: VideoAnalysisStatus;
  metadata: VideoMetadata | null;
  findings: VideoFrameFinding[];
  frames: VideoFrameResult[];
  coverage: VideoCoverage;
  warnings: string[];
  processing_time_ms: number;
}
