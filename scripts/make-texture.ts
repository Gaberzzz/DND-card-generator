// Draws the aged-parchment texture that lies over every card's parchment and title bar, and saves it as
// assets/frame/texture.png. It is original: made from noise with fixed seeds, so it comes out the same each
// time. Card runs only read the saved picture.
//
//   node scripts/make-texture.ts
//
// The texture is see-through brown, gold and rust. Inside the text margin it is kept faint, so body text stays
// easy to read; tests/texture.test.ts checks that.

import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

// The parchment inside the 3 mm border is 57 × 82 mm. Ten pixels per millimetre is 254 dpi.
const WIDTH = 570;
const HEIGHT = 820;
/** The bottom of the title bar, 13 mm from the card's top edge and so 10 mm into the texture. */
const BAR_BOTTOM = 100;
const OUT = fileURLToPath(new URL("../assets/frame/texture.png", import.meta.url));

/** Noise turned into a colour whose opacity follows the noise, with the low end cut off to make blotches. */
const layer = (id: string, frequency: number, octaves: number, seed: number, colour: string, slope: number, cut: number) => `
<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${seed}" stitchTiles="noStitch"/>
  <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0"/>
  <feComponentTransfer result="mask"><feFuncA type="linear" slope="${slope}" intercept="${-cut * slope}"/></feComponentTransfer>
  <feFlood flood-color="${colour}"/>
  <feComposite operator="in" in2="mask"/>
</filter>`;

// Each layer: [id, base frequency, octaves, seed, colour, slope, cut-off]. The colours are the card's own:
// the border's dark brown, the gold rule, and the transmutation title bar's rust.
const LAYERS = [
  ["stains", 0.006, 4, 11, "#7A4A22", 0.55, 0.43],
  ["mottle", 0.02, 5, 23, "#B08D3C", 0.55, 0.4],
  ["grain", 0.35, 3, 37, "#3A2A1C", 0.25, 0.4],
] as const;

/** A darker, burnt band along the edges, which fades out before the text margin 2 mm in. */
const edges = `
<linearGradient id="left" x1="0" x2="1"><stop offset="0" stop-color="#3A2A1C" stop-opacity="0.55"/><stop offset="1" stop-color="#3A2A1C" stop-opacity="0"/></linearGradient>
<linearGradient id="right" x1="1" x2="0"><stop offset="0" stop-color="#3A2A1C" stop-opacity="0.55"/><stop offset="1" stop-color="#3A2A1C" stop-opacity="0"/></linearGradient>
<linearGradient id="top" y1="0" y2="1" x1="0" x2="0"><stop offset="0" stop-color="#3A2A1C" stop-opacity="0.55"/><stop offset="1" stop-color="#3A2A1C" stop-opacity="0"/></linearGradient>
<linearGradient id="bottom" y1="1" y2="0" x1="0" x2="0"><stop offset="0" stop-color="#3A2A1C" stop-opacity="0.55"/><stop offset="1" stop-color="#3A2A1C" stop-opacity="0"/></linearGradient>
<radialGradient id="corners" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stop-color="#7A4A22" stop-opacity="0"/><stop offset="1" stop-color="#7A4A22" stop-opacity="0.15"/></radialGradient>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<defs>${LAYERS.map(([id, f, o, s, c, sl, cut]) => layer(id, f, o, s, c, sl, cut)).join("")}${edges}</defs>
${LAYERS.map(([id]) => {
  // Gold would make the title bars lighter, and the white title text harder to read, so it starts below them.
  const top = id === "mottle" ? BAR_BOTTOM : 0;
  return `<rect y="${top}" width="${WIDTH}" height="${HEIGHT - top}" filter="url(#${id})"/>`;
}).join("")}
<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#corners)"/>
<rect width="18" height="${HEIGHT}" fill="url(#left)"/>
<rect x="${WIDTH - 18}" width="18" height="${HEIGHT}" fill="url(#right)"/>
<rect width="${WIDTH}" height="18" fill="url(#top)"/>
<rect y="${HEIGHT - 18}" width="${WIDTH}" height="18" fill="url(#bottom)"/>
</svg>`;

mkdirSync(fileURLToPath(new URL("../assets/frame/", import.meta.url)), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`);
await page.screenshot({ path: OUT, omitBackground: true });
await browser.close();
console.log(`Saved ${OUT}`);
