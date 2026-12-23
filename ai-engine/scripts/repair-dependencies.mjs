import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { TextDecoder } from "node:util";

const require = createRequire(import.meta.url);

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

try {

  repairClipperEncoding();

} catch (error) {

  console.error(
    "[MosaicShield] Dependency repair failed:",
    error
  );

  process.exitCode = 1;

}
