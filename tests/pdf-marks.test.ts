import assert from "node:assert/strict";
import { test } from "node:test";
import { renderPdfs } from "../src/render.ts";
import { checkMargins, label } from "./helpers/check-page.ts";
import { readPdf } from "./helpers/read-pdf.ts";

test("labels and cut marks stay in the margins, on full and part-filled sheets", async () => {
  const pages = await readPdf((await renderPdfs(10)).combined);
  assert.deepEqual(
    pages.map((page) => label(page).text),
    ["Sheet 1 front", "Sheet 1 back", "Sheet 2 front", "Sheet 2 back"],
  );
  pages.forEach((page, i) => checkMargins(page, "a4", i % 2 === 0 ? "front" : "back"));
});

test("calibration pages have an arrow to the top of the page", async () => {
  const pages = await readPdf((await renderPdfs(18, {}, { calibration: true })).combined);
  assert.equal(pages.length, 4);
  for (const page of pages) {
    const words = page.texts.filter((text) => text.text === "Top of page");
    assert.equal(words.length, 1);
    assert.equal(words[0].angle, 0);
    // The arrow is one shaft and one open, three-point head that meet at the tip.
    const heads = page.lines.filter((line) => !line.closed && line.points.length === 3);
    assert.equal(heads.length, 1);
    const [left, tip, right] = heads[0].points;
    assert.ok(tip.y < left.y && tip.y < right.y, "the head points up");
    const shaft = page.lines.find(
      (line) => line.points.length === 2 && line.points.some((p) => Math.hypot(p.x - tip.x, p.y - tip.y) < 0.01),
    );
    assert.ok(shaft, "the shaft reaches the tip");
    assert.ok(words[0].y > tip.y);
  }
  const plain = await readPdf((await renderPdfs(1)).fronts);
  assert.ok(!plain[0].texts.some((text) => text.text === "Top of page"));
});
