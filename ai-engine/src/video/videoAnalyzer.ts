import { summarizeTemporalFindings } from "./temporalFindings";
import { VideoFrameExtractor } from "./frameExtractor";
import { analyzeVideoFrame } from "./frameAnalyzer";
import type { VideoFrameAnalysisOptions } from "./frameAnalyzer";
import { createVideoSamplingPlan } from "./frameSampler";
import { validateVideoFile } from "./videoValidation";
import { checkVideoCancellation } from "./videoMetadata";
import { DEFAULT_VIDEO_PROFILE } from "./videoConfig";
import type { VideoAnalysisResult, VideoAnalysisStatus, VideoAnalysisProgress, VideoMetadata, VideoFrameResult, VideoScanOptions } from "./videoTypes";

export interface VideoAnalysisInput {
  content_id: string;
  file: Blob;
}

export interface VideoAnalyzerOptions extends VideoScanOptions {
  client: VideoFrameAnalysisOptions["client"];
  config: VideoFrameAnalysisOptions["config"];
  faceConfig: VideoFrameAnalysisOptions["faceConfig"];
  timeoutMs?: number;
}

export async function analyzeVideo(
  input: VideoAnalysisInput,
  options: VideoAnalyzerOptions
): Promise<VideoAnalysisResult> {
  const startedAt = performance.now();
  const frames: VideoFrameResult[] = [];
  const warnings: string[] = [];
  let metadata: VideoMetadata | null = null;
  let extractor: VideoFrameExtractor | undefined;
  let plannedFrames = 0;
  let status: VideoAnalysisStatus = "error";
  const profile = options.profile ?? DEFAULT_VIDEO_PROFILE;

  function emitProgress(stage: VideoAnalysisProgress["stage"], progress: number): void {
    try {
      options.onProgress?.({
        stage,
        completed_frames: frames.length,
        total_frames: plannedFrames,
        progress: Math.max(0, Math.min(100, progress))
      });
    } catch {
      // UI callback failures must not interrupt video analysis.
    }
  }

  try {
    checkVideoCancellation(options.signal);
    emitProgress("validation", 0);

    if (!input.content_id.trim()) {
      throw new Error("Video content ID is required.");
    }

    validateVideoFile(input.file);
    checkVideoCancellation(options.signal);
    emitProgress("metadata", 3);

    extractor = await VideoFrameExtractor.open(input.file, options.signal);
    metadata = { ...extractor.metadata };

    checkVideoCancellation(options.signal);
    emitProgress("sampling", 6);

    const plan = createVideoSamplingPlan(metadata.duration_ms, profile);
    plannedFrames = plan.sample_count;

    emitProgress("analysis", 10);

    for (const sample of plan.samples) {
      checkVideoCancellation(options.signal);
      let frame: Awaited<ReturnType<VideoFrameExtractor["extract"]>> | undefined;

      try {
        frame = await extractor.extract(sample, options.signal);

        const result = await analyzeVideoFrame(frame, input.content_id, {
          client: options.client,
          config: options.config,
          faceConfig: options.faceConfig,
          profile,
          signal: options.signal,
          timeoutMs: options.timeoutMs
        });

        checkVideoCancellation(options.signal);
        frames.push(result);
        warnings.push(...result.warnings);

      } catch (error) {
        if (options.signal?.aborted || (error instanceof Error && error.name === "AbortError")) {
          throw new DOMException("Video analysis cancelled.", "AbortError");
        }

        const warning = `Frame ${sample.frame_index + 1} could not be analyzed.`;
        warnings.push(warning);

        frames.push({
          frame_index: sample.frame_index,
          timestamp_ms: frame?.timestamp_ms ?? sample.timestamp_ms,
          status: "error",
          findings: [],
          warnings: [warning]
        });

      } finally {
        frame?.release();
      }

      emitProgress("analysis", 10 + frames.length / plannedFrames * 85);
    }

    checkVideoCancellation(options.signal);
    emitProgress("consolidation", 97);
    checkVideoCancellation(options.signal);

    const usableFrames = frames.filter(frame => frame.status !== "error");

    status = usableFrames.length === 0
      ? "error"
      : frames.some(frame => frame.status !== "success") || warnings.length > 0
        ? "partial"
        : "success";

  } catch (error) {
    if (options.signal?.aborted || (error instanceof Error && error.name === "AbortError")) {
      status = "cancelled";
      warnings.push("Video analysis was cancelled. Completed findings were preserved.");
    } else {
      status = frames.some(frame => frame.status !== "error") ? "partial" : "error";
      warnings.push("Video analysis could not be completed.");
    }
  } finally {
    try {
      extractor?.close();
    } catch {
      warnings.push("Video decoder cleanup could not be completed normally.");
      if (status === "success") status = "partial";
    }
  }

  const usableFrames = frames.filter(frame => frame.status !== "error");

  const findings = frames.flatMap(frame => frame.findings);

  let temporalSummaries: ReturnType<typeof summarizeTemporalFindings> = [];

  try {
    temporalSummaries = summarizeTemporalFindings(findings);
  } catch {
    warnings.push("Temporal privacy summaries could not be generated. Original findings were preserved.");
    if (status === "success") status = "partial";
  }

  warnings.push(
    "Only sampled video frames were analyzed. Sensitive information between samples may be missed.",
    "Video audio was not analyzed.",
    "Embedded video location metadata was not analyzed."
  );

  if (status === "success" || status === "partial") {
    emitProgress("complete", 100);
  }

  return {
    content_id: input.content_id,
    status,
    metadata,
    findings,
    temporal_summaries: temporalSummaries,
    frames,
    coverage: {
      strategy: "sampled_frames",
      planned_frames: plannedFrames,
      analyzed_frames: usableFrames.length,
      successful_frames: frames.filter(frame => frame.status === "success").length,
      analyzed_timestamps_ms: usableFrames.map(frame => frame.timestamp_ms),
      full_video_scanned: false,
      audio_analyzed: false
    },
    warnings: [...new Set(warnings)],
    processing_time_ms: Math.round(performance.now() - startedAt)
  };
}
