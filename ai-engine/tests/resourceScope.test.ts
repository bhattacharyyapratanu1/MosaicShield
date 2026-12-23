import { describe, expect, it, vi } from "vitest";

import {
  OpenCVResourceScope
} from "../src/ocrBackend/resourceScope";

describe("OpenCV Resource Management", () => {

  it("starts with no resources", () => {
    const scope = new OpenCVResourceScope();

    expect(scope.size).toBe(0);
  });

  it("tracks a resource", () => {
    const scope = new OpenCVResourceScope();
    const resource = { delete: vi.fn() };

    scope.track(resource);

    expect(scope.size).toBe(1);
  });

  it("returns the original resource", () => {
    const scope = new OpenCVResourceScope();
    const resource = { delete: vi.fn() };

    expect(scope.track(resource)).toBe(resource);
  });

  it("prevents duplicate tracking", () => {
    const scope = new OpenCVResourceScope();
    const resource = { delete: vi.fn() };

    scope.track(resource);
    scope.track(resource);

    expect(scope.size).toBe(1);
  });

  it("releases tracked resources", () => {
    const scope = new OpenCVResourceScope();
    const resource = { delete: vi.fn() };

    scope.track(resource);
    scope.dispose();

    expect(resource.delete).toHaveBeenCalledTimes(1);
  });

  it("clears the resource count", () => {
    const scope = new OpenCVResourceScope();

    scope.track({ delete: vi.fn() });
    scope.dispose();

    expect(scope.size).toBe(0);
  });

  it("releases resources in reverse order", () => {
    const scope = new OpenCVResourceScope();
    const order: number[] = [];

    scope.track({ delete: () => { order.push(1); } });
    scope.track({ delete: () => { order.push(2); } });
    scope.track({ delete: () => { order.push(3); } });

    scope.dispose();

    expect(order).toEqual([3, 2, 1]);
  });

  it("prevents repeated deletion", () => {
    const scope = new OpenCVResourceScope();
    const resource = { delete: vi.fn() };

    scope.track(resource);
    scope.dispose();
    scope.dispose();

    expect(resource.delete).toHaveBeenCalledTimes(1);
  });

  it("rejects tracking after disposal", () => {
    const scope = new OpenCVResourceScope();

    scope.dispose();

    expect(() =>
      scope.track({ delete: vi.fn() })
    ).toThrow();
  });

  it("rejects invalid resources", () => {
    const scope = new OpenCVResourceScope();

    expect(() =>
      scope.track(null as any)
    ).toThrow();
  });

  it("rejects resources without a delete method", () => {
    const scope = new OpenCVResourceScope();

    expect(() =>
      scope.track({} as any)
    ).toThrow();
  });

  it("continues cleanup after a deletion failure", () => {
    const scope = new OpenCVResourceScope();
    const resource = { delete: vi.fn() };

    scope.track(resource);

    scope.track({
      delete: () => {
        throw new Error("Simulated deletion failure");
      }
    });

    expect(() => scope.dispose()).toThrow(AggregateError);

    expect(resource.delete).toHaveBeenCalledTimes(1);
    expect(scope.size).toBe(0);
  });

  it("collects multiple cleanup failures", () => {
    const scope = new OpenCVResourceScope();

    scope.track({
      delete: () => { throw new Error("Failure 1"); }
    });

    scope.track({
      delete: () => { throw new Error("Failure 2"); }
    });

    try {
      scope.dispose();
      throw new Error("Expected cleanup failure");
    } catch (error) {
      expect(error).toBeInstanceOf(AggregateError);
      expect((error as AggregateError).errors).toHaveLength(2);
    }
  });

  it("safely disposes an empty scope", () => {
    const scope = new OpenCVResourceScope();

    expect(() => scope.dispose()).not.toThrow();
  });

  it("cleans resources after processing fails", () => {
    const scope = new OpenCVResourceScope();
    const resource = { delete: vi.fn() };

    expect(() => {
      try {
        scope.track(resource);
        throw new Error("Processing failed");
      } finally {
        scope.dispose();
      }
    }).toThrow("Processing failed");

    expect(resource.delete).toHaveBeenCalledTimes(1);
  });

  it("keeps independent scopes isolated", () => {
    const first = new OpenCVResourceScope();
    const second = new OpenCVResourceScope();

    const a = { delete: vi.fn() };
    const b = { delete: vi.fn() };

    first.track(a);
    second.track(b);

    first.dispose();

    expect(a.delete).toHaveBeenCalledTimes(1);
    expect(b.delete).not.toHaveBeenCalled();

    second.dispose();

    expect(b.delete).toHaveBeenCalledTimes(1);
  });

});
