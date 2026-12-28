// Draws the tasky icon set from one glyph. Run: node scripts/make-icons.mjs
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";

// "tasky" in Cedarville Cursive, outlined in Figma (310 x 121). Cedarville is not installed here, so the shapes are stored as paths.
const NAME = readFileSync(new URL("./tasky-name.svg", import.meta.url), "utf8").match(/<path d="([^"]+)"/)[1];
const INK = "#1D1A16", CREAM = "#FBFAF9", RED = "#C33B22", WHITE = "#FFFFFF";
// Open ring and one dot, on a 100 grid. The gap holds the dot.
const glyph = (ring, dot) => `<path d="M73.2 43.8A24 24 0 1 1 56.2 26.8" stroke="${ring}" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="67" cy="33" r="5.5" fill="${dot}"/>`;
// Status bar: Android keeps only the shape, so a heavier ring and a bigger dot.
const badge = `<path d="M76 46A26 26 0 1 1 55 25" stroke="${WHITE}" stroke-width="12" stroke-linecap="round" fill="none"/><circle cx="70" cy="30" r="8" fill="${WHITE}"/>`;
const svg = (body, bg, rx = 0) => `<svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${bg ? `<rect width="100" height="100" rx="${rx}" fill="${bg}"/>` : ""}${body}</svg>`;
const png = (s, px, grid = 100) => sharp(Buffer.from(s), { density: 72 * (px / grid) }).resize(px, px).png().toBuffer();

// App icon on a 512 grid: the ring, then the name under it. `fit` shrinks the content for the maskable safe zone.
const lockup = (fit = 1) => `<g transform="translate(256 256) scale(${fit}) translate(-256 -256)"><g transform="translate(106 28) scale(3)">${glyph(CREAM, RED)}</g><g transform="translate(101 302)"><path d="${NAME}" fill="${CREAM}" stroke="${CREAM}" stroke-width="2.5" stroke-linejoin="round"/></g></g>`;
const icon = (fit, rx) => `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" rx="${rx}" fill="${INK}"/>${lockup(fit)}</svg>`;
const tile = icon(1, 115);
const square = icon(1, 0);
const maskable = icon(0.75, 0);
// Tab icon: no tile. The ring follows the system theme, the dot stays red.
const bare = `<svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><style>.r{stroke:${INK}}@media (prefers-color-scheme:dark){.r{stroke:${CREAM}}}</style><path class="r" d="M73.2 43.8A24 24 0 1 1 56.2 26.8" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="67" cy="33" r="5.5" fill="${RED}"/></svg>`;
writeFileSync("src/app/icon.svg", bare);
writeFileSync("public/icons/icon-192.png", await png(tile, 192, 512));
writeFileSync("public/icons/icon-512.png", await png(tile, 512, 512));
writeFileSync("public/icons/maskable-512.png", await png(maskable, 512, 512));
writeFileSync("src/app/apple-icon.png", await png(square, 180, 512));
writeFileSync("public/icons/badge-96.png", await png(svg(badge), 96));

// favicon.ico with PNG frames at 16, 32 and 48.
const sizes = [16, 32, 48];
// An .ico cannot follow the theme, so its ring is a mid grey that reads on both light and dark tabs.
const neutral = svg(glyph("#8A857E", RED));
const frames = await Promise.all(sizes.map((s) => png(neutral, s)));
const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let offset = 6 + 16 * sizes.length;
const dir = frames.map((f, i) => { const e = Buffer.alloc(16); e[0] = sizes[i]; e[1] = sizes[i]; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(f.length, 8); e.writeUInt32LE(offset, 12); offset += f.length; return e; });
writeFileSync("src/app/favicon.ico", Buffer.concat([head, ...dir, ...frames]));
console.log("icons written");
