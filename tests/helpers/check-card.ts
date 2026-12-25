import assert from "node:assert/strict";
import { near } from "./check-page.ts";
import type { PdfPage, PdfText, Point } from "./read-pdf.ts";

// The front contract's numbers are written out again here, so a mistake in the CSS can't hide.
const PT = 25.4 / 72;
export const ZONES = {
  "title bar": [5, 13], art: [14, 38], "type line": [39, 44], rolls: [45, 61], text: [62, 78], footer: [79, 83],
} as const;
type Zone = keyof typeof ZONES;

/** The words expected in each zone. Spaces aren't compared, because a PDF doesn't always keep them. */
export type ExpectedFront = {
  name: string;
  action: string;
  art: string;
  typeLine: string;
  /** Headings, then dice lines without circles, then labels, each read across both rolls. */
  rolls: string;
  circles: number;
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

export function checkFront(page: PdfPage, at: Point, expected: ExpectedFront) {
  const texts = textsIn(page, at);
  for (const { text, x, y, size, width } of texts) {
    assert.ok(x - width / 2 >= 4.95 && x + width / 2 <= 58.05, `"${text}" is inside the zones, across`);
    assert.ok(y - 0.7 * size >= 4.95 && y + 0.2 * size <= 83.05, `"${text}" is inside the zones, down`);
  }
  const zone = (name: Zone, points?: number) =>
    texts.filter(({ y, size }) =>
      y > ZONES[name][0] && y < ZONES[name][1] && (points === undefined || Math.abs(size - points * PT) < 0.02));
  const says = (actual: PdfText[], wanted: string, what: string) => assert.equal(squash(read(actual)), squash(wanted), what);
  says(zone("title bar", 10), expected.name, "name");
  says(zone("title bar", 7), expected.action, "action");
  says(zone("art", 7), expected.art, "art");
  says(zone("type line", 7), expected.typeLine, "type line");
  says(zone("rolls"), expected.rolls, "rolls");
  says(zone("text", 7), expected.text, "text");
  says(zone("footer", 7), expected.footer, "footer");
  const inZones = Object.keys(ZONES).reduce((sum, name) => sum + zone(name as Zone).length, 0);
  assert.equal(inZones, texts.length, "every text is in a zone");
  assert.ok(zone("rolls").every(({ size }) => [6, 7, 11].some((points) => Math.abs(size - points * PT) < 0.02)));

  const circles = page.circles.filter(({ x, y }) => x > at.x && x < at.x + 63 && y > at.y && y < at.y + 88);
  assert.equal(circles.length, expected.circles, "number of circles");
  for (const circle of circles) {
    near(circle.width, 9, 0.1, "circle width");
    const [x, y] = [circle.x - at.x, circle.y - at.y];
    assert.ok(y - 4.5 >= 44.95 && y + 4.5 <= 61.05, "circle is in the rolls zone");
    const before = zone("rolls").find((text) => {
      const gap = x - 4.5 - (text.x + text.width / 2);
      return /(\+|DC)\s*$/.test(text.text) && gap > -0.05 && gap < 2 && Math.abs(text.y - y) < 3;
    });
    assert.ok(before, "a + or DC comes just before the circle");
    assert.ok(zone("rolls", 6).some((text) => text.y > y + 4.5 && Math.abs(text.x - x) < 20), "label under the circle");
    const inside = texts.filter((text) => Math.hypot(text.x - x, text.y - y) < 4.5);
    assert.deepEqual(inside, [], "the circle is empty");
  }
  checkBorder(page, at);
}

export function checkBorder(page: PdfPage, at: Point) {
  const filled = (x: number, y: number, width: number, height: number, colour: string) =>
    page.fills.some((fill) => fill.colour.toLowerCase() === colour &&
      Math.hypot(fill.x - x, fill.y - y) < 0.1 && Math.hypot(fill.width - width, fill.height - height) < 0.05);
  assert.ok(filled(at.x, at.y, 63, 88, "#3a2a1c"), "border");
  assert.ok(filled(at.x + 3, at.y + 3, 57, 82, "#ffffff"), "white inside the 3 mm border");
}
