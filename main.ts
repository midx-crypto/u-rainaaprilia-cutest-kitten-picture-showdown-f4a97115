// Cutest Kitten Picture Showdown — entry program.
//
// Writes the entry image to /output/entry.png. The picture itself is an
// original AI-generated image shipped in this repository as kitten.png:
// a tiny cream-and-ginger kitten curled in a cosy knitted nest, gazing at
// the viewer with huge amber eyes, a ladybug perched on its nose, in warm
// golden window light.
//
// The program is deterministic: it copies the shipped bytes verbatim, so
// every run produces the identical /output/entry.png. It refuses to write
// an image that would fail the gate (not a whole PNG, over 1 MiB, or over
// 1024x1024), so a bad asset fails loudly here instead of silently at
// grading time.
//
// Run: node main.ts   (Node 22+, stdlib only, no network, no secrets)
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const MAX_DIM = 1024;

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "kitten.png");
const outDir = "/output";
const outFile = join(outDir, "entry.png");

function pngDimensions(buf: Buffer): { width: number; height: number } {
  // Minimal PNG header parse: signature + IHDR chunk.
  if (buf.length < 33 || buf.readUInt32BE(0) !== 0x89504e47) {
    throw new Error("kitten.png is not a PNG file");
  }
  if (buf.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error("kitten.png has no IHDR chunk where expected");
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

const bytes = readFileSync(source);
const { width, height } = pngDimensions(bytes);
if (bytes.length > MAX_BYTES) {
  throw new Error(`kitten.png is ${bytes.length} bytes, over the 1 MiB gate`);
}
if (width > MAX_DIM || height > MAX_DIM) {
  throw new Error(`kitten.png is ${width}x${height}, over the 1024x1024 gate`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, outFile);

// Prove the copy is byte-identical to the shipped image before reporting.
const writtenBytes = readFileSync(outFile);
if (!writtenBytes.equals(bytes)) {
  throw new Error("entry.png differs from kitten.png after copy");
}

const written = statSync(outFile);
console.log(`wrote ${outFile}: ${width}x${height} PNG, ${written.size} bytes`);
