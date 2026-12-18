// Regenerates src/app/favicon.ico and src/app/apple-icon.png from src/app/icon.svg. Run: node scripts/make-icons.mjs
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";

const svg = readFileSync("src/app/icon.svg");
const png = (s) => sharp(svg, { density: Math.ceil((72 * s) / 32) * 4 }).resize(s, s).png().toBuffer();

writeFileSync("src/app/apple-icon.png", await png(180));

// ICO with PNG payloads: 16, 32, 48.
const sizes = [16, 32, 48];
const imgs = await Promise.all(sizes.map(png));
const head = Buffer.alloc(6);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let off = 6 + 16 * sizes.length;
const dir = sizes.map((s, i) => {
  const e = Buffer.alloc(16);
  e.writeUInt8(s, 0); e.writeUInt8(s, 1); e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
  e.writeUInt32LE(imgs[i].length, 8); e.writeUInt32LE(off, 12);
  off += imgs[i].length;
  return e;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([head, ...dir, ...imgs]));
console.log("icons written");
