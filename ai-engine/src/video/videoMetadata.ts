import { VIDEO_LIMITS } from "./videoConfig";
import { validateVideoFile, validateVideoMetadata } from "./videoValidation";
import type { VideoMetadata } from "./videoTypes";

export function checkVideoCancellation(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException("Video analysis cancelled.", "AbortError");
  }
}

export function buildVideoMetadata(file: Blob, durationSeconds: number, width: number, height: number): VideoMetadata {
  const mimeType = validateVideoFile(file);
  const metadata: VideoMetadata = {
    duration_ms: durationSeconds * 1000,
    width,
    height,
    mime_type: mimeType,
    size_bytes: file.size
  };
  validateVideoMetadata(metadata);
  return metadata;
}

export async function extractVideoMetadata(file: Blob, signal?: AbortSignal): Promise<VideoMetadata> {
  checkVideoCancellation(signal);
  validateVideoFile(file);

  if (typeof document === "undefined") {
    throw new Error("Video metadata extraction requires a browser environment.");
  }

  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  video.playsInline = true;

  const objectUrl = URL.createObjectURL(file);

  try {
    return await new Promise<VideoMetadata>((resolve, reject) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;

      function cleanup(): void {
        if (timer !== undefined) clearTimeout(timer);
        video.removeEventListener("loadedmetadata", onLoaded);
        video.removeEventListener("error", onError);
        signal?.removeEventListener("abort", onAbort);
      }

      function fail(error: unknown): void {
        if (settled) return;
        settled = true;
        cleanup();
        reject(error);
      }

      function onLoaded(): void {
        if (settled) return;
        try {
          checkVideoCancellation(signal);
          const metadata = buildVideoMetadata(file, video.duration, video.videoWidth, video.videoHeight);
          settled = true;
          cleanup();
          resolve(metadata);
        } catch (error) {
          fail(error);
        }
      }

      function onError(): void {
        fail(new Error("The selected video could not be decoded by this browser."));
      }

      function onAbort(): void {
        fail(new DOMException("Video metadata extraction cancelled.", "AbortError"));
      }

      video.addEventListener("loadedmetadata", onLoaded);
      video.addEventListener("error", onError);
      signal?.addEventListener("abort", onAbort, { once: true });

      timer = setTimeout(() => {
        fail(new Error("Video metadata extraction timed out."));
      }, VIDEO_LIMITS.metadataTimeoutMs);

      if (signal?.aborted) {
        onAbort();
        return;
      }

      try {
        video.src = objectUrl;
        video.load();
      } catch (error) {
        fail(error);
      }
    });
  } finally {
    try {
      video.pause();
      video.removeAttribute("src");
      video.load();
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
}
