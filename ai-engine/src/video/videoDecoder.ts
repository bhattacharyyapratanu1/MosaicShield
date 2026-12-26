import { checkVideoCancellation } from "./videoMetadata";

export function waitForVideoState(
  video: HTMLVideoElement,
  events: readonly string[],
  isReady: () => boolean,
  timeoutMs: number,
  signal?: AbortSignal,
  start?: () => void
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function cleanup(): void {
      if (timer !== undefined) clearTimeout(timer);
      for (const event of events) video.removeEventListener(event, check);
      video.removeEventListener("error", onError);
      signal?.removeEventListener("abort", onAbort);
    }

    function fail(error: unknown): void {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    }

    function check(): void {
      if (settled) return;
      try {
        checkVideoCancellation(signal);
        if (video.error) throw new Error("Video decoding failed.");
        if (!isReady()) return;
        settled = true;
        cleanup();
        resolve();
      } catch (error) {
        fail(error);
      }
    }

    function onError(): void {
      fail(new Error("Video decoding failed."));
    }

    function onAbort(): void {
      fail(new DOMException("Video decoding cancelled.", "AbortError"));
    }

    for (const event of events) video.addEventListener(event, check);
    video.addEventListener("error", onError);
    signal?.addEventListener("abort", onAbort, { once: true });

    timer = setTimeout(() => {
      fail(new Error("Video decoding operation timed out."));
    }, timeoutMs);

    try {
      checkVideoCancellation(signal);
      start?.();
      check();
    } catch (error) {
      fail(error);
    }
  });
}
