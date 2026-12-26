import assert from "node:assert/strict";
import { test } from "node:test";
import { renderCards, renderPdfs } from "../src/render.ts";
import { checkMargins, checkPage, checkSamePage, near } from "./helpers/check-page.ts";
import { corner } from "./helpers/check-card.ts";
import { TEST_CARDS, printCards } from "./helpers/print-cards.ts";
import { bounds, readPdf } from "./helpers/read-pdf.ts";
import type { PdfPage, PdfText, Point } from "./helpers/read-pdf.ts";

const POINT = 25.4 / 72;
/** Written out again here, so a mistake in src/impose.ts can't hide. */
const miniCorner = (slot: number): Point => ({ x: 10.5 + 47.25 * (slot % 4), y: 16.5 + 66 * Math.floor(slot / 4) });
/** Where long-edge backs go: the column is mirrored. */
const miniBackCorner = (slot: number): Point => miniCorner(Math.floor(slot / 4) * 4 + 3 - (slot % 4));
const backCorner = (slot: number): Point => corner(Math.floor(slot / 3) * 3 + 2 - (slot % 3));

function textsAt(page: PdfPage, at: Point, width: number, height: number): PdfText[] {
  return page.texts
    .filter(({ x, y }) => x > at.x && x < at.x + width && y > at.y && y < at.y + height)
    .map((text) => ({ ...text, x: text.x - at.x, y: text.y - at.y }));
}

/** 17 cards: the six test cards, with twelve copies of the first. */
const SEVENTEEN = TEST_CARDS.map((entry, i) => ({ ...entry, qty: i === 0 ? 12 : 1 }));

test("17 mini cards make two sheets, each card the standard one at 75%", async () => {
  const mini = await printCards(SEVENTEEN, { size: "mini" });
  const standard = await printCards(SEVENTEEN);
  assert.deepEqual([mini.fronts.length, mini.backs.length, mini.combined.length], [2, 2, 4]);
  for (const page of mini.combined) {
    near(page.width, 210, 0.2, "page width");
    near(page.height, 297, 0.2, "page height");
  }
  const sides = [
    { miniPage: mini.fronts[0], standardPage: standard.fronts[0], miniAt: miniCorner, standardAt: corner },
    { miniPage: mini.backs[0], standardPage: standard.backs[0], miniAt: miniBackCorner, standardAt: backCorner },
  ];
  for (const { miniPage, standardPage, miniAt, standardAt } of sides) {
    // The same card is in the same slot in both sizes, though slots are in different places.
    for (let slot = 0; slot < 9; slot++) {
      const big = textsAt(standardPage, standardAt(slot), 63, 88);
      const small = textsAt(miniPage, miniAt(slot), 47.25, 66);
      assert.ok(big.length > 0, `card in slot ${slot} has text`);
      assert.equal(small.length, big.length, `slot ${slot} has the same texts`);
      for (const text of big) {
        const match = small.find((item) => item.text === text.text && Math.abs(item.x - 0.75 * text.x) <= 0.3 &&
          Math.abs(item.y - 0.75 * text.y) <= 0.3);
        assert.ok(match, `"${text.text}" in slot ${slot} is at 75% of its place`);
        near(match.size, 0.75 * text.size, 0.05 * POINT, `"${text.text}" size`);
      }
    }
  }
  const smallest = Math.min(...mini.fronts.flatMap((page) =>
    Array.from({ length: 16 }, (_, slot) => textsAt(page, miniCorner(slot), 47.25, 66)).flat().map((text) => text.size)));
  assert.ok(smallest >= 4.5 * POINT - 0.01, `smallest mini text is ${smallest / POINT} pt`);
});

test("standard is the default size", async () => {
  const [plain, standard] = await Promise.all([renderCards(SEVENTEEN), renderCards(SEVENTEEN, { size: "standard" })]);
  const [a, b] = [await readPdf(plain.pdfs!.combined), await readPdf(standard.pdfs!.combined)];
  assert.equal(a.length, b.length);
  a.forEach((page, i) => checkSamePage(page, b[i]));
});

for (const flip of ["long", "short"] as const) {
  for (const count of [1, 16, 17, 32]) {
    test(`${count} mini boxes on A4, ${flip} edge, land behind their fronts`, async () => {
      const pdfs = await renderPdfs(count, { size: "mini", flip }, { calibration: count === 32 });
      const sheets = Math.ceil(count / 16);
      const numbers = Array.from({ length: count }, (_, i) => i + 1);
      for (const [file, sides] of [[pdfs.fronts, ["front"]], [pdfs.backs, ["back"]], [pdfs.combined, ["front", "back"]]] as const) {
        const pages = await readPdf(file);
        assert.equal(pages.length, sheets * sides.length);
        pages.forEach((page, i) => {
          const side = sides[i % sides.length];
          const sheet = Math.floor(i / sides.length);
          checkPage(page, { size: "mini", flip, side, boxes: numbers.slice(sheet * 16, sheet * 16 + 16) });
          checkMargins(page, "a4", side, "mini");
        });
      }
    });
  }
}

test("mini backs take the offset and the reversed order, and fronts don't change", async () => {
  const [plain, moved] = await Promise.all([{}, { backDx: 1.5, backDy: -0.5 }].map(async (changes) =>
    readPdf((await renderPdfs(32, { size: "mini", ...changes }, { calibration: true })).combined)));
  for (const i of [0, 2]) checkSamePage(moved[i], plain[i]);
  for (const i of [1, 3]) {
    assert.equal(moved[i].texts.length, plain[i].texts.length);
    moved[i].texts.forEach((text, n) => {
      near(text.x - plain[i].texts[n].x, 1.5, 0.05, `"${text.text}" moved right`);
      near(text.y - plain[i].texts[n].y, -0.5, 0.05, `"${text.text}" moved up`);
    });
    moved[i].lines.forEach((line, n) => line.points.forEach((point, p) => {
      near(point.x - plain[i].lines[n].points[p].x, 1.5, 0.05, "line moved right");
      near(point.y - plain[i].lines[n].points[p].y, -0.5, 0.05, "line moved up");
    }));
  }
  const same = await renderPdfs(32, { size: "mini" });
  const reversed = await renderPdfs(32, { size: "mini", backsOrder: "reverse" });
  const [sameBacks, reversedBacks] = [await readPdf(same.backs), await readPdf(reversed.backs)];
  checkSamePage(reversedBacks[0], sameBacks[1]);
  checkSamePage(reversedBacks[1], sameBacks[0]);
  for (const file of ["fronts", "combined"] as const) {
    const [a, b] = [await readPdf(same[file]), await readPdf(reversed[file])];
    a.forEach((page, i) => checkSamePage(page, b[i]));
  }
});

for (const flip of ["long", "short"] as const) {
  test(`mini calibration, ${flip} edge: hairlines sit in one box, with scales behind them`, async () => {
    const pages = await readPdf((await renderPdfs(32, { size: "mini", flip }, { calibration: true })).combined);
    // The box in row 1, column 1 on A4.
    const box = { left: 10.5 + 47.25, top: 16.5 + 66, right: 10.5 + 2 * 47.25, bottom: 16.5 + 2 * 66 };
    for (const [front, back] of [[pages[0], pages[1]], [pages[2], pages[3]]]) {
      const open = (page: PdfPage) => page.lines.filter((line) => !line.closed && line.points.length === 2).map(bounds);
      const across = open(front).filter((line) => Math.abs(line.width - 12) < 0.05 && line.height < 0.01);
      const down = open(front).filter((line) => Math.abs(line.height - 12) < 0.05 && line.width < 0.01);
      assert.equal(across.length, 1, "one horizontal hairline");
      assert.equal(down.length, 1, "one vertical hairline");
      for (const line of [across[0], down[0]]) {
        assert.ok(line.x > box.left && line.x + line.width < box.right && line.y > box.top && line.y + line.height < box.bottom,
          "hairline inside the box");
      }
      const through = (x: number, y: number) => (flip === "long" ? { x: 210 - x, y } : { x, y: 297 - y });
      const zeroX = through(down[0].x, down[0].y + 6);
      const zeroY = through(across[0].x + 6, across[0].y);
      const ticks = open(back);
      const horizontal = ticks.filter((tick) => tick.width < 0.01 && tick.height < 5);
      const vertical = ticks.filter((tick) => tick.height < 0.01 && tick.width < 5);
      assert.equal(horizontal.length, 25);
      assert.equal(vertical.length, 25);
      near(Math.min(...horizontal.map((tick) => tick.x)) + 6, zeroX.x, 0.05, "horizontal zero");
      near(Math.min(...vertical.map((tick) => tick.y)) + 6, zeroY.y, 0.05, "vertical zero");
      const outlines = back.lines.filter((line) => line.closed && line.points.length === 4).map(bounds)
        .filter((outline) => Math.abs(outline.width - 47.25) < 0.05 && Math.abs(outline.height - 66) < 0.05);
      for (const page of [front, back]) {
        const arrow = page.texts.find((text) => text.text === "Top of page")!;
        const column = { left: 10.5 + 47.25, right: 10.5 + 2 * 47.25 };
        assert.ok(arrow.x - arrow.width / 2 > column.left + 2.25 && arrow.x + arrow.width / 2 < column.right - 2.25,
          "the arrow is inside one box");
        const words = page.texts.filter((text) => text.text === "back" || text.text === "front")
          .filter((text) => text.x > column.left && text.x < column.right);
        for (const word of words) assert.ok(Math.abs(word.y - arrow.y) >= 3, `"Top of page" is clear of "${word.text}"`);
      }
      const labels = back.texts.filter((text) => /^([+−]?\d|Add to.*|--back-d[xy])$/.test(text.text));
      assert.ok(labels.length >= 12);
      for (const text of labels) {
        const [left, right] = [text.x - text.width / 2, text.x + text.width / 2];
        assert.ok(outlines.some((o) => left > o.x && right < o.x + o.width && text.y > o.y && text.y - text.size < o.y + o.height),
          `scale label "${text.text}" is inside one box`);
      }
    }
  });
}

for (const flip of ["long", "short"] as const) {
  for (const count of [1, 17, 32]) {
    test(`${count} mini boxes on US Letter, ${flip} edge`, async () => {
      const pdfs = await renderPdfs(count, { size: "mini", paper: "letter", flip }, { calibration: count === 32 });
      const numbers = Array.from({ length: count }, (_, i) => i + 1);
      const pages = await readPdf(pdfs.combined);
      assert.equal(pages.length, 2 * Math.ceil(count / 16));
      pages.forEach((page, i) => {
        const side = i % 2 === 0 ? "front" : "back";
        const sheet = Math.floor(i / 2);
        checkPage(page, { paper: "letter", size: "mini", flip, side, boxes: numbers.slice(sheet * 16, sheet * 16 + 16) });
        checkMargins(page, "letter", side, "mini");
      });
    });
  }
}
