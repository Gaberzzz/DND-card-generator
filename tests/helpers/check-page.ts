import assert from "node:assert/strict";
import { bounds } from "./read-pdf.ts";
import type { PdfPage } from "./read-pdf.ts";

// Expected sizes and mirroring are written out again here, so a mistake in src/impose.ts can't hide.
const SIZES = {
  a4: { width: 210, height: 297 },
  letter: { width: 215.9, height: 279.4 },
};
/** Card sizes, and each paper's margins for them. */
const CARDS = {
  standard: { width: 63, height: 88, drift: 3, columns: 3, rows: 3, margins: { a4: [10.5, 16.5], letter: [13.45, 7.7] } },
  mini: { width: 47.25, height: 66, drift: 2.25, columns: 4, rows: 4, margins: { a4: [10.5, 16.5], letter: [13.45, 7.7] } },
};
export type CardSize = keyof typeof CARDS;
export type Expected = {
  paper?: keyof typeof SIZES;
  size?: CardSize;
  flip?: "long" | "short";
  side: "front" | "back";
  boxes: number[];
  dx?: number;
  dy?: number;
};

export function near(actual: number, expected: number, limit: number, what: string) {
  assert.ok(Math.abs(actual - expected) <= limit, `${what}: ${actual} should be within ${limit} of ${expected}`);
}


/** Checks page size, and that exactly the expected boxes are there, in place and the right way up. */
export function checkPage(page: PdfPage, expected: Expected) {
  const { paper = "a4", size: cardSize = "standard", flip = "long", side, boxes, dx = 0, dy = 0 } = expected;
  const size = SIZES[paper];
  near(page.width, size.width, 0.2, "page width");
  near(page.height, size.height, 0.2, "page height");
  const card = CARDS[cardSize];
  const [left, top] = card.margins[paper];

  const rectangles = page.lines.filter((line) => line.closed && line.points.length === 4).map(bounds);
  const sized = (width: number, height: number) => (box: { width: number; height: number }) =>
    Math.abs(box.width - width) < 0.05 && Math.abs(box.height - height) < 0.05;
  const outlines = rectangles.filter(sized(card.width, card.height));
  const inner = rectangles.filter(sized(card.width - 2 * card.drift, card.height - 2 * card.drift));
  const numbers = page.texts.filter((text) => text.size > 8);
  assert.equal(outlines.length, boxes.length, "number of outlines");
  assert.equal(inner.length, boxes.length, "number of drift lines");
  assert.deepEqual(numbers.map((text) => Number(text.text)).sort((a, b) => a - b), boxes);

  boxes.forEach((number, slot) => {
    let row = Math.floor(slot / card.columns);
    let col = slot % card.columns;
    let angle = 0;
    if (side === "back" && flip === "long") col = card.columns - 1 - col;
    if (side === "back" && flip === "short") [row, angle] = [card.rows - 1 - row, 180];
    const x = left + card.width * col + dx;
    const y = top + card.height * row + dy;
    const at = (left: number, top: number) => (box: { x: number; y: number }) =>
      Math.abs(box.x - left) <= 0.1 && Math.abs(box.y - top) <= 0.1;
    assert.ok(outlines.some(at(x, y)), `box ${number} has an outline at ${x}, ${y}`);
    assert.ok(inner.some(at(x + card.drift, y + card.drift)), `box ${number} has a drift line`);
    const text = numbers.find((item) => item.text === String(number))!;
    near(text.x, x + card.width / 2, 0.5, `box ${number} number, across`);
    near(text.y, y + card.height / 2, 8 * (card.width / 63), `box ${number} number, down`);
    assert.equal(text.angle, angle, `box ${number} rotation`);
    const word = page.texts.find(
      (item) => item.text === side && item.x > x && item.x < x + card.width && item.y > y && item.y < y + card.height,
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

/** Checks the label, and that fronts have a cut mark at each end of every grid line (16 standard, 20 mini), running 3 mm outwards and backs have none. */
export function checkMargins(page: PdfPage, paper: keyof typeof SIZES, side: "front" | "back", cardSize: CardSize = "standard") {
  const { width, height } = SIZES[paper];
  const card = CARDS[cardSize];
  const [left, top] = card.margins[paper];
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
    for (let i = 0; i <= card.columns; i++) for (const y of [top - 3, bottom]) expected.push([left + card.width * i, y, 0, 3]);
    for (let i = 0; i <= card.rows; i++) for (const x of [left - 3, right]) expected.push([x, top + card.height * i, 3, 0]);
  }
  assert.equal(marks.length, expected.length, "number of cut marks");
  for (const [x, y, w, h] of expected) {
    assert.ok(
      marks.some((m) => Math.hypot(m.x - x, m.y - y) < 0.1 && Math.hypot(m.width - w, m.height - h) < 0.05),
      `cut mark at ${x}, ${y}`,
    );
  }
}
