import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { chromium } from "playwright";
import { textureCss } from "../src/templates/card.ts";
import { BAR_COLOURS, INK, PARCHMENT, TEXTURE_FILE, WHITE, loadTexture } from "../src/templates/frame.ts";

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const light = ([r, g, b]: number[]) => {
  const [lr, lg, lb] = [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
};
const contrast = (a: number[], b: number[]) => {
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** The texture's pixels: 10 per millimetre, starting at the inside of the 3 mm border. */
async function readTexture() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    return await page.evaluate(async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height);
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      return { width: image.width, height: image.height, data: Array.from(context.getImageData(0, 0, image.width, image.height).data) };
    }, loadTexture());
  } finally {
    await browser.close();
  }
}

const texture = await readTexture();

/** The worst contrast between `text` and the texture laid over `under`, in a box given in card millimetres. */
function worst(under: string, text: string, box: { left: number; top: number; right: number; bottom: number }) {
  const [base, ink] = [channels(under), channels(text)];
  let lowest = Infinity;
  for (let y = (box.top - 3) * 10; y < (box.bottom - 3) * 10; y++) {
    for (let x = (box.left - 3) * 10; x < (box.right - 3) * 10; x++) {
      const at = (y * texture.width + x) * 4;
      const alpha = texture.data[at + 3] / 255;
      const seen = base.map((value, i) => value * (1 - alpha) + texture.data[at + i] * alpha);
      lowest = Math.min(lowest, contrast(seen, ink));
    }
  }
  return lowest;
}

test("the texture covers the parchment inside the border", () => {
  assert.equal(texture.width, 570);
  assert.equal(texture.height, 820);
});

test("body text stays easy to read on the texture", () => {
  const ratio = worst(PARCHMENT, INK, { left: 5, top: 14, right: 58, bottom: 83 });
  assert.ok(ratio >= 7, `body text is ${ratio.toFixed(2)}:1 at its worst`);
});

test("white title text stays easy to read on every textured title bar", () => {
  for (const [key, colour] of Object.entries(BAR_COLOURS)) {
    const ratio = worst(colour, WHITE, { left: 5, top: 5, right: 58, bottom: 13 });
    assert.ok(ratio >= 4.5, `white on ${key} is ${ratio.toFixed(2)}:1 at its worst`);
  }
});

test("the texture is drawn once in the CSS, for fronts and rules backs only", () => {
  const css = textureCss("data:image/png;base64,AAAA");
  assert.match(css, /^\.card\[data-side\]::before \{/);
  assert.match(css, /left: 30px; top: 30px; width: 570px; height: 820px;/);
  assert.match(css, /url\(data:image\/png;base64,AAAA\)/);
});

test("a missing or broken texture stops the run and says how to fix it", () => {
  const folder = mkdtempSync(join(tmpdir(), "texture-"));
  assert.throws(() => loadTexture(join(folder, "none.png")), /none\.png: not found\. Run node scripts\/make-texture\.ts/);
  writeFileSync(join(folder, "bad.png"), "not a picture");
  assert.throws(() => loadTexture(join(folder, "bad.png")), /bad\.png: isn't a PNG picture/);
  assert.ok(loadTexture(TEXTURE_FILE).startsWith("data:image/png;base64,"));
});
