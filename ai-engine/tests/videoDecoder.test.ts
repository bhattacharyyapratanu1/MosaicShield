import { describe, expect, it, vi } from "vitest";
import { waitForVideoState } from "../src/video/videoDecoder";

class MockVideo extends EventTarget {
  readyState = 0;
  error: MediaError | null = null;
  asVideo(): HTMLVideoElement {
    return this as unknown as HTMLVideoElement;
  }
}

describe("Video decoder reliability", () => {
  it("resolves when the video is already ready", async () => {
    const video = new MockVideo();
    video.readyState = 2;
    await expect(waitForVideoState(video.asVideo(), ["loadeddata"], () => video.readyState >= 2, 1000)).resolves.toBeUndefined();
  });

  it("waits for asynchronous decoding", async () => {
    const video = new MockVideo();
    const pending = waitForVideoState(video.asVideo(), ["loadeddata"], () => video.readyState >= 2, 1000);
    video.readyState = 2;
    video.dispatchEvent(new Event("loadeddata"));
    await expect(pending).resolves.toBeUndefined();
  });

  it("ignores events until the requested state is ready", async () => {
    const video = new MockVideo();
    const ready = vi.fn(() => video.readyState >= 2);
    const pending = waitForVideoState(video.asVideo(), ["loadedmetadata", "loadeddata"], ready, 1000);
    video.readyState = 1;
    video.dispatchEvent(new Event("loadedmetadata"));
    video.readyState = 2;
    video.dispatchEvent(new Event("loadeddata"));
    await expect(pending).resolves.toBeUndefined();
    expect(ready).toHaveBeenCalledTimes(3);
  });

  it("runs the start callback", async () => {
    const video = new MockVideo();
    const start = vi.fn(() => { video.readyState = 2; });
    await waitForVideoState(video.asVideo(), ["loadeddata"], () => video.readyState >= 2, 1000, undefined, start);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("handles synchronous events from the start callback", async () => {
    const video = new MockVideo();
    await expect(waitForVideoState(video.asVideo(), ["loadeddata"], () => video.readyState >= 2, 1000, undefined, () => {
      video.readyState = 2;
      video.dispatchEvent(new Event("loadeddata"));
    })).resolves.toBeUndefined();
  });

  it("rejects decoder error events", async () => {
    const video = new MockVideo();
    const pending = waitForVideoState(video.asVideo(), ["loadeddata"], () => false, 1000);
    video.dispatchEvent(new Event("error"));
    await expect(pending).rejects.toThrow(/decoding failed/);
  });

  it("rejects an existing decoder error", async () => {
    const video = new MockVideo();
    video.error = {} as MediaError;
    await expect(waitForVideoState(video.asVideo(), ["loadeddata"], () => true, 1000)).rejects.toThrow(/decoding failed/);
  });

  it("rejects start callback failures", async () => {
    const video = new MockVideo();
    await expect(waitForVideoState(video.asVideo(), ["loadeddata"], () => false, 1000, undefined, () => {
      throw new Error("Start failed.");
    })).rejects.toThrow(/Start failed/);
  });

  it("rejects readiness callback failures", async () => {
    const video = new MockVideo();
    await expect(waitForVideoState(video.asVideo(), ["loadeddata"], () => {
      throw new Error("Readiness failed.");
    }, 1000)).rejects.toThrow(/Readiness failed/);
  });

  it("rejects operations that time out", async () => {
    const video = new MockVideo();
    await expect(waitForVideoState(video.asVideo(), ["loadeddata"], () => false, 10)).rejects.toThrow(/timed out/);
  });

  it("rejects pre-cancelled operations without starting", async () => {
    const video = new MockVideo();
    const controller = new AbortController();
    const start = vi.fn();
    controller.abort();
    await expect(waitForVideoState(video.asVideo(), ["loadeddata"], () => false, 1000, controller.signal, start)).rejects.toMatchObject({ name: "AbortError" });
    expect(start).not.toHaveBeenCalled();
  });

  it("cancels an active decoding operation", async () => {
    const video = new MockVideo();
    const controller = new AbortController();
    const pending = waitForVideoState(video.asVideo(), ["loadeddata"], () => false, 1000, controller.signal);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });

  it("removes video listeners after success", async () => {
    const video = new MockVideo();
    const remove = vi.spyOn(video, "removeEventListener");
    await waitForVideoState(video.asVideo(), ["loadeddata", "seeked"], () => true, 1000);
    expect(remove.mock.calls.map(call => call[0])).toEqual(["loadeddata", "seeked", "error"]);
  });

  it("removes video listeners after failure", async () => {
    const video = new MockVideo();
    const remove = vi.spyOn(video, "removeEventListener");
    const pending = waitForVideoState(video.asVideo(), ["loadeddata"], () => false, 1000);
    video.dispatchEvent(new Event("error"));
    await expect(pending).rejects.toThrow();
    expect(remove.mock.calls.map(call => call[0])).toEqual(["loadeddata", "error"]);
  });

  it("removes the cancellation listener after success", async () => {
    const video = new MockVideo();
    const controller = new AbortController();
    const remove = vi.spyOn(controller.signal, "removeEventListener");
    await waitForVideoState(video.asVideo(), ["loadeddata"], () => true, 1000, controller.signal);
    expect(remove).toHaveBeenCalledWith("abort", expect.any(Function));
  });

  it("ignores subsequent events after completion", async () => {
    const video = new MockVideo();
    const ready = vi.fn(() => true);
    await waitForVideoState(video.asVideo(), ["loadeddata"], ready, 1000);
    video.dispatchEvent(new Event("loadeddata"));
    video.dispatchEvent(new Event("error"));
    expect(ready).toHaveBeenCalledTimes(1);
  });

  it("allows a new operation after an earlier failure", async () => {
    const video = new MockVideo();
    const pending = waitForVideoState(video.asVideo(), ["loadeddata"], () => false, 1000);
    video.dispatchEvent(new Event("error"));
    await expect(pending).rejects.toThrow();
    video.readyState = 2;
    await expect(waitForVideoState(video.asVideo(), ["loadeddata"], () => video.readyState >= 2, 1000)).resolves.toBeUndefined();
  });
});
