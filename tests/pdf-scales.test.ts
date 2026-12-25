import assert from "node:assert/strict";
import { test } from "node:test";
import { renderPdfs } from "../src/render.ts";
import { near } from "./helpers/check-page.ts";
import { bounds, readPdf } from "./helpers/read-pdf.ts";
import type { PdfPage } from "./helpers/read-pdf.ts";

const [WIDTH, HEIGHT] = [210, 297];

// Hairlines are the only 12 mm open lines on a front.
function hairlines(page: PdfPage) {
  const lines = page.lines.filter((line) => !line.closed && line.points.length === 2).map(bounds);
  const across = lines.filter((box) => Math.abs(box.width - 12) < 0.05 && box.height < 0.01);
  const down = lines.filter((box) => Math.abs(box.height - 12) < 0.05 && box.width < 0.01);
  assert.equal(across.length, 1, "one horizontal hairline");
  assert.equal(down.length, 1, "one vertical hairline");
  return { x: down[0].x, y: across[0].y, downMiddle: down[0].y + 6, acrossMiddle: across[0].x + 6 };
}

/** Finds each scale's printed value to position, and its tick positions. */
function scales(page: PdfPage) {
  const values = page.texts.filter((text) => /^[+−]?\d$/.test(text.text) && text.size < 4);
  const parse = (text: string) => Number(text.replace("−", "-"));
  const ticks = page.lines.filter((line) => !line.closed && line.points.length === 2).map(bounds);
  const horizontal = ticks.filter((box) => box.width < 0.01 && box.height < 5);
  const vertical = ticks.filter((box) => box.height < 0.01 && box.width < 5);
  return { values: values.map((text) => ({ ...text, value: parse(text.text) })), horizontal, vertical };
}

for (const flip of ["long", "short"] as const) {
  test(`${flip} edge: scales sit behind the hairlines and read as corrections`, async () => {
    const pages = await readPdf((await renderPdfs(18, { flip }, { calibration: true })).combined);
    for (const [front, back] of [[pages[0], pages[1]], [pages[2], pages[3]]]) {
      const hair = hairlines(front);
      const through = (x: number, y: number) => (flip === "long" ? { x: WIDTH - x, y } : { x, y: HEIGHT - y });
      const zeroX = through(hair.x, hair.downMiddle);
      const zeroY = through(hair.acrossMiddle, hair.y);
      const { values, horizontal, vertical } = scales(back);

      const steps = Array.from({ length: 25 }, (_, i) => -6 + i / 2);
      assert.equal(horizontal.length, steps.length);
      assert.equal(vertical.length, steps.length);
      horizontal.sort((a, b) => a.x - b.x).forEach((tick, i) => {
        near(tick.x, zeroX.x + steps[i], 0.05, "horizontal tick");
        assert.ok(Math.abs(tick.y - zeroX.y) < 6, "the hairline crosses the horizontal scale");
      });
      vertical.sort((a, b) => a.y - b.y).forEach((tick, i) => {
        near(tick.y, zeroY.y + steps[i], 0.05, "vertical tick");
        assert.ok(Math.abs(tick.x - zeroY.x) < 6, "the hairline crosses the vertical scale");
      });

      // Values grow to the right on one scale and downwards on the other.
      const across = values.filter((v) => Math.abs(v.y - zeroX.y) < 8 && Math.abs(v.x - zeroX.x) < 7);
      const down = values.filter((v) => Math.abs(v.x - zeroY.x) < 8 && Math.abs(v.y - zeroY.y) < 8);
      for (const list of [across, down]) {
        assert.ok(list.some((v) => v.value < 0) && list.some((v) => v.value > 0) && list.some((v) => v.value === 0));
        for (const v of list) assert.equal(v.angle, 0);
      }
      for (const v of across) near(v.x - zeroX.x, v.value, 0.6, `horizontal value ${v.value}`);
      for (const v of down) near(v.y - 0.32 * v.size - zeroY.y, v.value, 0.3, `vertical value ${v.value}`);

      const words = back.texts.map((text) => text.text).join(" ");
      assert.ok(words.includes("--back-dx") && words.includes("--back-dy"));
    }
  });
}

test("a back printed 1 mm right and 2 mm down reads -1 and -2", async () => {
  for (const flip of ["long", "short"] as const) {
    // Moving the backs stands in for printer drift.
    const drift = { flip, backDx: 1, backDy: 2 };
    const [front, back] = await readPdf((await renderPdfs(9, drift, { calibration: true })).combined);
    const hair = hairlines(front);
    const x = flip === "long" ? WIDTH - hair.x : hair.x;
    const y = flip === "long" ? hair.y : HEIGHT - hair.y;
    const { values, horizontal, vertical } = scales(back);
    const zeros = values.filter((value) => value.value === 0);
    assert.equal(zeros.length, 2);
    // The tick beside each printed zero is where that scale starts counting.
    const zeroX = Math.min(...horizontal.map((t) => t.x)) + 6;
    const zeroY = Math.min(...vertical.map((t) => t.y)) + 6;
    assert.ok(zeros.some((zero) => Math.abs(zero.x - zeroX) < 0.1));
    assert.ok(zeros.some((zero) => Math.abs(zero.y - 0.32 * zero.size - zeroY) < 0.3));
    near(x - zeroX, -1, 0.05, "horizontal reading");
    near(y - zeroY, -2, 0.05, "vertical reading");
  }
});
