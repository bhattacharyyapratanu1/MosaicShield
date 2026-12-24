import {
  readFileSync,
  writeFileSync
} from "node:fs";

import { createRequire } from "node:module";

import { TextDecoder } from "node:util";

import { createHash } from "node:crypto";

import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);

function sha256(data) {

  return createHash("sha256")
    .update(data)
    .digest("hex")
    .toUpperCase();

}

function repairClipperEncoding() {

  const path = require.resolve("js-clipper");

  const original = readFileSync(path);

  try {

    new TextDecoder("utf-8", {
      fatal: true
    }).decode(original);

    console.log(
      "[MosaicShield] js-clipper encoding is already valid UTF-8."
    );

    return;

  } catch {

    const corrected = new TextDecoder(
      "windows-1252"
    ).decode(original);

    writeFileSync(path, corrected, "utf8");

    new TextDecoder("utf-8", {
      fatal: true
    }).decode(readFileSync(path));

    console.log(
      "[MosaicShield] js-clipper encoding repaired successfully."
    );

  }

}

function repairRecognitionGrouping() {

  const entry = require.resolve(
    "@gutenye/ocr-common"
  );

  const buildDirectory = dirname(entry);

  const packagePath = join(
    buildDirectory,
    "..",
    "package.json"
  );

  const metadata = JSON.parse(
    readFileSync(packagePath, "utf8")
  );

  if (
    metadata.name !== "@gutenye/ocr-common" ||
    metadata.version !== "1.4.9"
  ) {

    throw new Error(
      "Unsupported OCR dependency version."
    );

  }

  const path = join(
    buildDirectory,
    "models",
    "Recognition.js"
  );

  const expectedHash =
    "87B46D1EAA06B43720C8F47443912539BA8F9DBA20D14774EBC458FF5157887A";

  const originalStatement =
    "    mainLine = afAfRec(mainLine);";

  const replacementStatement =
    "    // MosaicShield: preserve independent recognition regions.";

  const bytes = readFileSync(path);

  const source = new TextDecoder("utf-8", {
    fatal: true
  }).decode(bytes);

  const originalCount =
    source.split(originalStatement).length - 1;

  const replacementCount =
    source.split(replacementStatement).length - 1;

  if (
    originalCount === 0 &&
    replacementCount === 1
  ) {

    const restored = source.replace(
      replacementStatement,
      originalStatement
    );

    if (
      sha256(Buffer.from(restored, "utf8")) !==
      expectedHash
    ) {

      throw new Error(
        "Unexpected modifications in patched OCR dependency."
      );

    }

    console.log(
      "[MosaicShield] Recognition grouping correction already applied."
    );

    return;

  }

  if (sha256(bytes) !== expectedHash) {

    throw new Error(
      "OCR dependency fingerprint mismatch."
    );

  }

  if (
    originalCount !== 1 ||
    replacementCount !== 0
  ) {

    throw new Error(
      "Unexpected OCR recognition implementation."
    );

  }

  const corrected = source.replace(
    originalStatement,
    replacementStatement
  );

  const restored = corrected.replace(
    replacementStatement,
    originalStatement
  );

  if (
    sha256(Buffer.from(restored, "utf8")) !==
    expectedHash
  ) {

    throw new Error(
      "OCR correction integrity verification failed."
    );

  }

  writeFileSync(path, corrected, "utf8");

  if (
    readFileSync(path, "utf8") !== corrected
  ) {

    throw new Error(
      "OCR correction write verification failed."
    );

  }

  console.log(
    "[MosaicShield] Recognition grouping correction applied successfully."
  );

}

try {

  repairClipperEncoding();

  repairRecognitionGrouping();

} catch (error) {

  console.error(
    "[MosaicShield] Dependency repair failed:",
    error
  );

  process.exitCode = 1;

}
