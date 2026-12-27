import assert from "node:assert/strict";
import { near } from "./check-page.ts";
import type { PdfPage, PdfText, Point } from "./read-pdf.ts";

// The front contract's numbers are written out again here, so a mistake in the CSS can't hide.
const PT = 25.4 / 72;
export const ZONES = {
  "title bar": [5, 10], art: [11, 38], "type line": [39, 44], rolls: [45, 61], text: [62, 78], footer: [79, 83],
} as const;
type Zone = keyof typeof ZONES;

/** The words expected in each zone. Spaces aren't compared, because a PDF doesn't always keep them. */
export type ExpectedFront = {
  name: string;
  /** In points. 10 if left out. */
  nameSize?: number;
  action: string;
  art: string;
  typeLine: string;
  /** Headings, then dice lines without circles, then labels, each read across both rolls. */
  rolls: string;
  circles: number;
  /** What each circle holds, in reading order. Without it, every circle must be empty. */
  numbers?: string[];
  text: string;
  footer: string;
};

/** The top left corner of a front on an A4 page. */
export const corner = (slot: number): Point => ({ x: 10.5 + 63 * (slot % 3), y: 16.5 + 88 * Math.floor(slot / 3) });

export function textsIn(page: PdfPage, at: Point): PdfText[] {
  return page.texts
    .filter(({ x, y }) => x > at.x && x < at.x + 63 && y > at.y && y < at.y + 88)
    .map((text) => ({ ...text, x: text.x - at.x, y: text.y - at.y }));
}

const read = (texts: PdfText[]) =>
  texts.toSorted((a, b) => (Math.abs(a.y - b.y) > 0.3 ? a.y - b.y : a.x - b.x)).map((text) => text.text).join("");
const squash = (text: string) => text.replace(/\s+/g, "");

/** A name is on one line, and its size is 10 pt unless it had to shrink. */
function checkName(texts: PdfText[], name: string, points = 10) {
  assert.equal(squash(read(texts)), squash(name), "name");
  for (const { text, y, size } of texts) {
    near(size, points * PT, 0.02, `size of "${text}"`);
    near(y, texts[0].y, 0.01, "the name is on one line");
  }
}

export function checkFront(page: PdfPage, at: Point, expected: ExpectedFront) {
  const all = textsIn(page, at);
  const circles = page.circles
    .filter(({ x, y }) => x > at.x && x < at.x + 63 && y > at.y && y < at.y + 88)
    .map((circle) => ({ ...circle, x: circle.x - at.x, y: circle.y - at.y }))
    .toSorted((a, b) => (Math.abs(a.y - b.y) > 0.3 ? a.y - b.y : a.x - b.x));
  const inCircle = (text: PdfText) => circles.some(({ x, y }) => Math.hypot(text.x - x, text.y - 0.35 * text.size - y) < 4.2);
  // Numbers inside circles are checked below, so the rolls zone is read without them.
  const texts = all.filter((text) => !inCircle(text));
  for (const { text, x, y, size, width } of all) {
    assert.ok(x - width / 2 >= 4.95 && x + width / 2 <= 58.05, `"${text}" is inside the zones, across`);
    assert.ok(y - 0.7 * size >= 4.95 && y + 0.2 * size <= 83.05, `"${text}" is inside the zones, down`);
  }
  const zone = (name: Zone, points?: number) =>
    texts.filter(({ y, size }) =>
      y > ZONES[name][0] && y < ZONES[name][1] && (points === undefined || Math.abs(size - points * PT) < 0.02));
  const says = (actual: PdfText[], wanted: string, what: string) => assert.equal(squash(read(actual)), squash(wanted), what);
  checkName(zone("title bar"), expected.name, expected.nameSize);
  says(zone("art", 7), expected.art, "art");
  says(zone("type line", 7), expected.typeLine + expected.action, "type line, then action");
  near(Math.max(...zone("type line").map(({ x, width }) => x + width / 2)), 58, 0.1, "the action ends at the right margin");
  says(zone("rolls"), expected.rolls, "rolls");
  says(zone("text", 7), expected.text, "text");
  says(zone("footer", 7), expected.footer, "footer");
  const inZones = Object.keys(ZONES).reduce((sum, name) => sum + zone(name as Zone).length, 0);
  assert.equal(inZones, texts.length, "every text is in a zone");
  assert.ok(zone("rolls").every(({ size }) => [6, 7, 11].some((points) => Math.abs(size - points * PT) < 0.02)));

  assert.equal(circles.length, expected.circles, "number of circles");
  if (expected.numbers) assert.equal(expected.numbers.length, circles.length, "a number for each circle");
  for (const [i, circle] of circles.entries()) {
    near(circle.width, 9, 0.1, "circle width");
    const { x, y } = circle;
    assert.ok(y - 4.5 >= 44.95 && y + 4.5 <= 61.05, "circle is in the rolls zone");
    const before = zone("rolls").find((text) => {
      const gap = x - 4.5 - (text.x + text.width / 2);
      return /(\+|DC)\s*$/.test(text.text) && gap > -0.05 && gap < 2 && Math.abs(text.y - y) < 3;
    });
    assert.ok(before, "a + or DC comes just before the circle");
    assert.ok(zone("rolls", 6).some((text) => text.y > y + 4.5 && Math.abs(text.x - x) < 20), "label under the circle");
    const inside = all.filter((text) => Math.hypot(text.x - x, text.y - 0.35 * text.size - y) < 4.5);
    const wanted = expected.numbers?.[i];
    if (wanted === undefined) {
      assert.deepEqual(inside, [], "the circle is empty");
      continue;
    }
    assert.equal(squash(read(inside)), wanted, "the number in the circle");
    for (const text of inside) {
      near(text.size, 11 * PT, 0.02, `"${text.text}" is 11 pt`);
      near(text.x, x, 0.3, `"${text.text}" is centred across`);
      near(text.y - 0.35 * text.size, y, 0.3, `"${text.text}" is centred down`);
    }
  }
  checkBorder(page, at);
}

export const BACK_ZONES = { "back title bar": [5, 10], "back rules": [11, 78], "back footer": [79, 83] } as const;

/** The words expected on a rules back. `rules` is everything in the rules zone, in order. */
export type ExpectedBack = { name: string; nameSize?: number; rules: string; id: string };

const MARGINS = { a4: { side: 10.5, top: 16.5 }, letter: { side: 13.45, top: 7.7 } };

/** The top left corner of a back, as seen on the back page. */
export function backCorner(slot: number, paper: "a4" | "letter" = "a4", flip: "long" | "short" = "long"): Point {
  const [row, col] = [Math.floor(slot / 3), slot % 3];
  const [backRow, backCol] = flip === "long" ? [row, 2 - col] : [2 - row, col];
  return { x: MARGINS[paper].side + 63 * backCol, y: MARGINS[paper].top + 88 * backRow };
}

/** The texts on a back, measured from its own top left corner, whichever way up it is. */
export function backTexts(page: PdfPage, at: Point, angle: 0 | 180 = 0): PdfText[] {
  return textsIn(page, at).map((text) => (angle === 0 ? text : { ...text, x: 63 - text.x, y: 88 - text.y }));
}

export function checkBack(page: PdfPage, at: Point, expected: ExpectedBack, angle: 0 | 180 = 0) {
  const texts = backTexts(page, at, angle);
  const check = (name: keyof typeof BACK_ZONES, points: number, wanted: string) => {
    const [top, bottom] = BACK_ZONES[name];
    const found = texts.filter(({ y }) => y > top && y < bottom);
    assert.equal(squash(read(found)), squash(wanted), name);
    for (const { text, x, y, size, width } of found) {
      near(size, points * PT, 0.02, `size of "${text}"`);
      assert.ok(x - width / 2 >= 4.95 && x + width / 2 <= 58.05, `"${text}" is inside ${name}, across`);
      assert.ok(y - 0.7 * size >= top - 0.05 && y + 0.2 * size <= bottom + 0.05, `"${text}" is inside ${name}, down`);
    }
    return found.length;
  };
  const inZones = check("back title bar", expected.nameSize ?? 10, expected.name) + check("back rules", 7, expected.rules) + check("back footer", 6, expected.id);
  assert.equal(inZones, texts.length, "every text is in a zone");
  assert.ok(texts.every((text) => text.angle === angle), "the right way up");
  assert.ok(!page.circles.some(({ x, y }) => x > at.x && x < at.x + 63 && y > at.y && y < at.y + 88), "no circles");
  checkBorder(page, at);
}

export function checkBorder(page: PdfPage, at: Point) {
  const filled = (x: number, y: number, width: number, height: number, colour: string) =>
    page.fills.some((fill) => fill.colour.toLowerCase() === colour &&
      Math.hypot(fill.x - x, fill.y - y) < 0.1 && Math.hypot(fill.width - width, fill.height - height) < 0.05);
  assert.ok(filled(at.x, at.y, 63, 88, "#3a2a1c"), "border");
  assert.ok(filled(at.x + 3, at.y + 3, 57, 82, "#f6ecd4"), "parchment inside the 3 mm border");
}
