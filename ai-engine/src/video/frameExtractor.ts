import { VIDEO_LIMITS } from "./videoConfig";
import { validateVideoFile } from "./videoValidation";
import { buildVideoMetadata, checkVideoCancellation } from "./videoMetadata";
import { calculateVideoFrameDimensions } from "./frameGeometry";
import { waitForVideoState } from "./videoDecoder";
import type { VideoMetadata } from "./videoTypes";
import type { VideoFrameSample } from "./frameSampler";

export interface ExtractedVideoFrame {
  frame_index: number;
  timestamp_ms: number;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  resized: boolean;
  release: () => void;
}

export class VideoFrameExtractor {
  private closed = false;
  private busy = false;
  private readonly controller = new AbortController();

  private constructor(
    private readonly video: HTMLVideoElement,
    private readonly objectUrl: string,
    public readonly metadata: Readonly<VideoMetadata>
  ) {}

  static async open(file: Blob, signal?: AbortSignal): Promise<VideoFrameExtractor> {
    checkVideoCancellation(signal);
    validateVideoFile(file);

    if (typeof document === "undefined") {
      throw new Error("Video frame extraction requires a browser environment.");
    }

    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;

    const objectUrl = URL.createObjectURL(file);

    try {
      await waitForVideoState(
        video,
        ["loadedmetadata", "loadeddata", "canplay"],
        () => video.readyState >= 1,
        VIDEO_LIMITS.metadataTimeoutMs,
        signal,
        () => { video.src = objectUrl; video.load(); }
      );

      const metadata = buildVideoMetadata(file, video.duration, video.videoWidth, video.videoHeight);
      checkVideoCancellation(signal);
      return new VideoFrameExtractor(video, objectUrl, Object.freeze(metadata));
    } catch (error) {
      try {
        video.pause();
        video.removeAttribute("src");
        video.load();
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
      throw error;
    }
  }

  async extract(sample: VideoFrameSample, signal?: AbortSignal): Promise<ExtractedVideoFrame> {
    if (this.closed) throw new Error("Video frame extractor is closed.");
    if (this.busy) throw new Error("Video frame extractor is already processing a frame.");
    checkVideoCancellation(signal);

    if (!Number.isSafeInteger(sample.frame_index) || sample.frame_index < 0) {
      throw new Error("Invalid video frame index.");
    }

    if (!Number.isFinite(sample.timestamp_ms) || sample.timestamp_ms < 0 || sample.timestamp_ms >= this.metadata.duration_ms) {
      throw new Error("Invalid video frame timestamp.");
    }

    this.busy = true;
    const combinedSignal = signal ? AbortSignal.any([signal, this.controller.signal]) : this.controller.signal;
    let canvas: HTMLCanvasElement | undefined;

    try {
      const targetTime = sample.timestamp_ms / 1000;

      await waitForVideoState(
        this.video,
        ["seeked", "loadeddata", "canplay", "timeupdate"],
        () => !this.video.seeking && this.video.readyState >= 2 && Math.abs(this.video.currentTime - targetTime) <= 0.05,
        VIDEO_LIMITS.frameSeekTimeoutMs,
        combinedSignal,
        () => { this.video.currentTime = targetTime; }
      );

      checkVideoCancellation(combinedSignal);

      const dimensions = calculateVideoFrameDimensions(this.video.videoWidth, this.video.videoHeight);
      canvas = document.createElement("canvas");
      canvas.width = dimensions.width;
      canvas.height = dimensions.height;

      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Video frame canvas is unavailable.");

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(this.video, 0, 0, dimensions.width, dimensions.height);

      const outputCanvas = canvas;
      let released = false;

      return {
        frame_index: sample.frame_index,
        timestamp_ms: this.video.currentTime * 1000,
        canvas: outputCanvas,
        width: dimensions.width,
        height: dimensions.height,
        resized: dimensions.resized,
        release: () => {
          if (released) return;
          released = true;
          outputCanvas.width = 0;
          outputCanvas.height = 0;
        }
      };
    } catch (error) {
      if (canvas) { canvas.width = 0; canvas.height = 0; }
      throw error;
    } finally {
      this.busy = false;
    }
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.controller.abort();

    try {
      this.video.pause();
      this.video.removeAttribute("src");
      this.video.load();
    } finally {
      URL.revokeObjectURL(this.objectUrl);
    }
  }
}
