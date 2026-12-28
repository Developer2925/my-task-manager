// Draws the README banner (light and dark) from the logo glyph and outlined name. Run: node scripts/make-banner.mjs
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";

const NAME = readFileSync(new URL("./tasky-name.svg", import.meta.url), "utf8").match(/<path d="([^"]+)"/)[1];
const RED = "#C33B22";
const ring = (c) => `<path d="M73.2 43.8A24 24 0 1 1 56.2 26.8" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="67" cy="33" r="5.5" fill="${RED}"/>`;
// Ring left, name right, centred on a 1280 x 360 canvas.
const banner = (ink, bg) => `<svg width="1280" height="360" viewBox="0 0 1280 360" xmlns="http://www.w3.org/2000/svg"><rect width="1280" height="360" fill="${bg}"/><g transform="translate(240 40) scale(2.8)">${ring(ink)}</g><g transform="translate(485 105) scale(1.6)"><path d="${NAME}" fill="${ink}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/></g></svg>`;
for (const [n, ink, bg] of [["light", "#1D1A16", "#FBFAF9"], ["dark", "#FBFAF9", "#1D1A16"]])
  writeFileSync(`assets/banner-${n}.png`, await sharp(Buffer.from(banner(ink, bg)), { density: 144 }).resize(1280, 360).png().toBuffer());
console.log("banners written");
