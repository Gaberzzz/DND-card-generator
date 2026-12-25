import assert from "node:assert/strict";
import { bounds } from "./read-pdf.ts";
import type { PdfPage } from "./read-pdf.ts";

// Expected sizes and mirroring are written out again here, so a mistake in src/impose.ts can't hide.
const SIZES = {
  a4: { width: 210, height: 297, side: 10.5, top: 16.5 },
  letter: { width: 215.9, height: 279.4, side: 13.45, top: 7.7 },
};
export type Expected = {
  paper?: keyof typeof SIZES;
  flip?: "long" | "short";
  side: "front" | "back";
  boxes: number[];
  dx?: number;
  dy?: number;
};

export function near(actual: number, expected: number, limit: number, what: string) {
  assert.ok(Math.abs(actual - expected) <= limit, `${what}: ${actual} should be within ${limit} of ${expected}`);
}

export function paperSize(paper: keyof typeof SIZES) {
  return SIZES[paper];
}

/** Checks page size, and that exactly the expected boxes are there, in place and the right way up. */
export function checkPage(page: PdfPage, expected: Expected) {
  const { paper = "a4", flip = "long", side, boxes, dx = 0, dy = 0 } = expected;
  const size = SIZES[paper];
  near(page.width, size.width, 0.2, "page width");
  near(page.height, size.height, 0.2, "page height");

  const rectangles = page.lines.filter((line) => line.closed && line.points.length === 4).map(bounds);
  const outlines = rectangles.filter((box) => Math.abs(box.width - 63) < 0.05 && Math.abs(box.height - 88) < 0.05);
  const inner = rectangles.filter((box) => Math.abs(box.width - 57) < 0.05 && Math.abs(box.height - 82) < 0.05);
  const numbers = page.texts.filter((text) => text.size > 8);
  assert.equal(outlines.length, boxes.length, "number of outlines");
  assert.equal(inner.length, boxes.length, "number of drift lines");
  assert.deepEqual(numbers.map((text) => Number(text.text)).sort((a, b) => a - b), boxes);

  boxes.forEach((number, slot) => {
    let row = Math.floor(slot / 3);
    let col = slot % 3;
    let angle = 0;
    if (side === "back" && flip === "long") col = 2 - col;
    if (side === "back" && flip === "short") [row, angle] = [2 - row, 180];
    const x = size.side + 63 * col + dx;
    const y = size.top + 88 * row + dy;
    const at = (left: number, top: number) => (box: { x: number; y: number }) =>
      Math.abs(box.x - left) <= 0.1 && Math.abs(box.y - top) <= 0.1;
    assert.ok(outlines.some(at(x, y)), `box ${number} has an outline at ${x}, ${y}`);
    assert.ok(inner.some(at(x + 3, y + 3)), `box ${number} has a drift line`);
    const text = numbers.find((item) => item.text === String(number))!;
    near(text.x, x + 31.5, 0.5, `box ${number} number, across`);
    near(text.y, y + 44, 8, `box ${number} number, down`);
    assert.equal(text.angle, angle, `box ${number} rotation`);
    const word = page.texts.find(
      (item) => item.text === side && item.x > x && item.x < x + 63 && item.y > y && item.y < y + 88,
    );
    assert.ok(word, `box ${number} says ${side}`);
    assert.equal(word.angle, angle);
    assert.equal(word.y > text.y, angle === 0, `box ${number} has "${side}" under its number`);
  });
}

/** Checks that two pages show the same text and lines in the same places. */
export function checkSamePage(a: PdfPage, b: PdfPage) {
  const round = (page: PdfPage) =>
    JSON.parse(JSON.stringify(page, (_, value) => (typeof value === "number" ? Number(value.toFixed(2)) : value)));
  assert.deepEqual(round(a), round(b));
}

export function label(page: PdfPage) {
  const found = page.texts.filter((text) => text.text.startsWith("Sheet"));
  assert.equal(found.length, 1, "one sheet label");
  return found[0];
}

/** Checks the label, and that fronts have 16 cut marks running 3 mm outwards and backs have none. */
export function checkMargins(page: PdfPage, paper: keyof typeof SIZES, side: "front" | "back") {
  const { width, height, side: left, top } = SIZES[paper];
  const [right, bottom] = [width - left, height - top];
  const text = label(page);
  assert.ok(text.y < top, "label is above the grid");
  assert.ok(text.y - 0.75 * text.size >= 5, "label is at least 5 mm from the paper edge");
  assert.ok(text.size >= 7 * (25.4 / 72) - 0.01, "label is at least 7 pt");

  const marks = page.lines
    .filter((line) => !line.closed)
    .map(bounds)
    .filter((box) => box.x < left - 0.05 || box.y < top - 0.05 || box.x + box.width > right + 0.05 ||
      box.y + box.height > bottom + 0.05);
  const expected: number[][] = [];
  if (side === "front") {
    for (let i = 0; i <= 3; i++) {
      for (const y of [top - 3, bottom]) expected.push([left + 63 * i, y, 0, 3]);
      for (const x of [left - 3, right]) expected.push([x, top + 88 * i, 3, 0]);
    }
  }
  assert.equal(marks.length, expected.length, "number of cut marks");
  for (const [x, y, w, h] of expected) {
    assert.ok(
      marks.some((m) => Math.hypot(m.x - x, m.y - y) < 0.1 && Math.hypot(m.width - w, m.height - h) < 0.05),
      `cut mark at ${x}, ${y}`,
    );
  }
}
