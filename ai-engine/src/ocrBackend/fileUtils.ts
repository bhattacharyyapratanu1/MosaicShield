import { FileUtilsBase } from "@gutenye/ocr-common";

export class MosaicFileUtils extends FileUtilsBase {

  static async read(path: string): Promise<string> {

    if (
      typeof path !== "string" ||
      path.trim().length === 0
    ) {
      throw new Error("Invalid OCR asset path.");
    }

    const url = new URL(
      path,
      globalThis.location.href
    );

    if (
      url.origin !== globalThis.location.origin ||
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    ) {
      throw new Error(
        "OCR assets must use the local application origin."
      );
    }

    const response = await fetch(url.href, {
      method: "GET",
      mode: "same-origin",
      credentials: "omit",
      redirect: "error",
      cache: "default",
      referrerPolicy: "no-referrer"
    });

    if (!response.ok) {
      throw new Error(
        `Could not load OCR asset: HTTP ${response.status}.`
      );
    }

    const content = await response.text();

    if (content.trim().length === 0) {
      throw new Error("OCR asset is empty.");
    }

    return content;

  }

}
