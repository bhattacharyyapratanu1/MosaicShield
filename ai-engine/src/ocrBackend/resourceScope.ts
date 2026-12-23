export interface DisposableResource {
  delete(): void;
}

export class OpenCVResourceScope {

  private resources: DisposableResource[] = [];

  private tracked = new Set<DisposableResource>();

  private disposed = false;

  track<T extends DisposableResource>(
    resource: T
  ): T {

    if (this.disposed) {
      throw new Error(
        "OpenCV resource scope is already disposed."
      );
    }

    if (
      !resource ||
      typeof resource.delete !== "function"
    ) {
      throw new Error("Invalid OpenCV resource.");
    }

    if (!this.tracked.has(resource)) {

      this.resources.push(resource);

      this.tracked.add(resource);

    }

    return resource;

  }

  get size(): number {

    return this.resources.length;

  }

  dispose(): void {

    if (this.disposed) {
      return;
    }

    this.disposed = true;

    const errors: unknown[] = [];

    while (this.resources.length > 0) {

      const resource = this.resources.pop()!;

      this.tracked.delete(resource);

      try {

        resource.delete();

      } catch (error) {

        errors.push(error);

      }

    }

    if (errors.length > 0) {

      throw new AggregateError(
        errors,
        "One or more OpenCV resources could not be released."
      );

    }

  }

}
