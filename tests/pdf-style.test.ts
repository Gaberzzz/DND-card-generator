import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Character } from "../src/schema.ts";
import { backCorner, corner } from "./helpers/check-card.ts";
import { near } from "./helpers/check-page.ts";
import { TEST_CARDS, entries, printCards, spell } from "./helpers/print-cards.ts";
import type { Box, PdfPage, PdfText, Point } from "./helpers/read-pdf.ts";

const WIZARD: Character = {
  modifiers: { STR: -1, DEX: 2, CON: 1, INT: 3, WIS: 1, CHA: 0 },
  proficiency: 2,
  spellAbility: "INT",
  proficientWeapons: ["shortbow"],
};

const BORDER = "#3a2a1c";
const PARCHMENT = "#f6ecd4";
const IVORY = "#fbf7ec";
const GOLD = "#b08d3c";
const INK = "#2b2118";
const WHITE = "#ffffff";
/** The test cards' title bars, in deck order. */
const BARS = ["#4f5b66", "#4f5b66", "#a3341f", "#a3341f", "#2f5d8a", "#a3341f"];

const [blank, filled] = await Promise.all([printCards(TEST_CARDS), printCards(TEST_CARDS, {}, undefined, WIZARD)]);

/** Things on the card at `at`, measured from its top left corner. */
const inCard = <T extends Point>(items: T[], at: Point) =>
  items.filter(({ x, y }) => x > at.x - 0.5 && x < at.x + 63.5 && y > at.y - 0.5 && y < at.y + 88.5)
    .map((item) => ({ ...item, x: item.x - at.x, y: item.y - at.y }));
const fillsIn = (page: PdfPage, at: Point, colour: string) => inCard(page.fills, at).filter((fill) => fill.colour.toLowerCase() === colour);
const has = (fills: Box[], x: number, y: number, width: number, height: number) =>
  fills.some((fill) => Math.abs(fill.x - x) < 0.1 && Math.abs(fill.y - y) < 0.1 && Math.abs(fill.width - width) < 0.1 && Math.abs(fill.height - height) < 0.1);

/** Gold lines on the card at `at`, as boxes from their points, with their widths. */
function goldLines(page: PdfPage, at: Point) {
  return page.lines.filter((line) => line.colour?.toLowerCase() === GOLD).flatMap((line) => {
    const xs = line.points.map((point) => point.x - at.x);
    const ys = line.points.map((point) => point.y - at.y);
    const box = { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
    return box.x > -0.5 && box.x + box.width < 63.5 && box.y > -0.5 && box.y + box.height < 88.5 ? [{ ...box, line, lineWidth: line.width! }] : [];
  });
}

function checkFrame(page: PdfPage, at: Point, bar: string, side: "front" | "back") {
  assert.ok(has(fillsIn(page, at, BORDER), 0, 0, 63, 88), "border");
  assert.ok(has(fillsIn(page, at, PARCHMENT), 3, 3, 57, 82), "parchment");
  assert.equal(has(fillsIn(page, at, IVORY), 5, 11, 53, 22), side === "front", "ivory art zone on fronts only");
  assert.ok(has(fillsIn(page, at, bar), 4, 4, 55, 6), `title bar ${bar}`);
  const lines = goldLines(page, at);
  const rule = lines.filter(({ x, y, width, height, lineWidth }) =>
    Math.abs(x - 4) < 0.05 && Math.abs(y - 4) < 0.05 && Math.abs(width - 55) < 0.05 && Math.abs(height - 80) < 0.05 && Math.abs(lineWidth - 0.3) < 0.02);
  assert.equal(rule.length, 1, "gold rule at 4 mm");
  const separators = lines.filter(({ height, lineWidth }) => height < 0.01 && Math.abs(lineWidth - 0.15) < 0.02).map(({ y }) => Number(y.toFixed(2)));
  assert.deepEqual(separators.toSorted((a, b) => a - b), side === "front" ? [44.5, 61.5, 78.5] : [78.5], "separators");
  const outline = lines.filter(({ x, y, width, height, lineWidth }) =>
    Math.abs(x - 5) < 0.05 && Math.abs(y - 11) < 0.05 && Math.abs(width - 53) < 0.05 && Math.abs(height - 22) < 0.05 && Math.abs(lineWidth - 0.2) < 0.02);
  assert.equal(outline.length, side === "front" ? 1 : 0, "art outline");
  const leaves = fillsIn(page, at, GOLD).filter(({ width, height }) => width < 1.3 && height < 1.3);
  assert.equal(leaves.length, 4, "a leaf in each corner");
  for (const leaf of leaves) {
    const [left, top] = [Math.min(leaf.x, 63 - leaf.x - leaf.width), Math.min(leaf.y, 88 - leaf.y - leaf.height)];
    assert.ok(left >= 3.3 && top >= 3.3 && left + leaf.width <= 4.55 && top + leaf.height <= 4.55, "leaf inside its corner square");
  }
  // Title bar words are white, and so are the banner's on fronts, because every test card takes an action. All others
  // are dark brown.
  for (const { x, y, colour } of inCard(page.textColours, at)) {
    assert.equal(colour.toLowerCase(), (y > 4 && y < 10.5) || (side === "front" && y > 33 && y < 38) ? WHITE : INK, `text colour at ${x.toFixed(1)}, ${y.toFixed(1)}`);
  }
}

test("every front and back has the frame and its title bar colour", () => {
  for (const { fronts, backs } of [blank, filled]) {
    for (const [slot, bar] of BARS.entries()) {
      checkFrame(fronts[0], corner(slot), bar, "front");
      checkFrame(backs[0], backCorner(slot), bar, "back");
    }
  }
});

test("every front and rules back has the parchment texture inside its border, and blank slots have none", () => {
  for (const { fronts, backs } of [blank, filled]) {
    for (const [page, cornerOf] of [[fronts[0], corner], [backs[0], backCorner]] as const) {
      assert.equal(page.textures.length, BARS.length, "one texture for each card");
      for (const slot of BARS.keys()) {
        const at = cornerOf(slot);
        assert.ok(page.textures.some(({ x, y, width, height }) =>
          Math.abs(x - at.x - 3) < 0.1 && Math.abs(y - at.y - 3) < 0.1 && Math.abs(width - 57) < 0.1 && Math.abs(height - 82) < 0.1),
        `texture on card ${slot + 1}`);
      }
    }
  }
});

test("circles stay white with a dark outline", () => {
  for (const { fronts } of [blank, filled]) {
    const [page] = fronts;
    assert.equal(page.circles.length, 7);
    for (const circle of page.circles) {
      assert.ok(page.fills.some((fill) => fill.colour.toLowerCase() === WHITE && Math.hypot(fill.x + fill.width / 2 - circle.x, fill.y + fill.height / 2 - circle.y) < 0.1), "white inside");
      assert.ok(page.strokes.some((stroke) => stroke.colour.toLowerCase() === INK && Math.hypot(stroke.x + stroke.width / 2 - circle.x, stroke.y + stroke.height / 2 - circle.y) < 0.1), "dark outline");
    }
  }
});

type Position = { text: string; x: number; y: number };
const STEP5: Record<string, { texts: Position[]; circles: { x: number; y: number; width: number }[] }> =
  JSON.parse(readFileSync("tests/fixtures/step5-positions.json", "utf8"));

/** Where a point is on its card, from the A4 page's top left corner. */
const onCard = ({ x, y }: Point) => ({ x: (x - 10.5) % 63, y: (y - 16.5) % 88 });

const NAMES = TEST_CARDS.map(({ card }) => card.name);

function checkPositions(page: PdfPage, expected: (typeof STEP5)[string], side: "front" | "back") {
  for (const old of expected.texts) {
    const { y } = onCard(old);
    // The title bar is 3 mm less tall than in step 5, so names are 1.5 mm higher, and rules on backs start 3 mm
    // higher. The action moved to the ability banner, and a spell's level is only on the type line.
    if (y > 5 && y < 13 && !NAMES.includes(old.text)) continue;
    const up = y > 5 && y < 13 ? 1.5 : side === "back" && y > 14 && y < 78 ? 3 : 0;
    // The type line's text starts after its 2.6 mm icon and a 0.8 mm gap, and the art zone's word is under the type icon.
    if (y > 14 && y < 38 && /^(Weapon|Spell)$/.test(old.text)) continue;
    if (y > 39 && y < 44 && old.text === "Action") continue;
    const shift = y > 39 && y < 44 ? 3.4 : 0;
    const found = page.texts.find((text) => text.text === old.text && Math.abs(text.y - old.y + up) < 0.1 && Math.abs(text.x - old.x - shift) < 0.1);
    assert.ok(found, `"${old.text}" at ${old.x}, ${old.y} is where it was in step 5`);
  }
  assert.equal(page.circles.length, expected.circles.length);
  for (const old of expected.circles) {
    assert.ok(page.circles.some((circle) => Math.hypot(circle.x - old.x, circle.y - old.y) < 0.1 && Math.abs(circle.width - old.width) < 0.1), "circle where it was");
  }
}

test("text and circles are where they were in step 5, apart from what the shorter title bar moved", () => {
  checkPositions(blank.fronts[0], STEP5["test-cards-fronts"], "front");
  checkPositions(blank.backs[0], STEP5["test-cards-backs"], "back");
  checkPositions(filled.fronts[0], STEP5["starter-wizard-fronts"], "front");
});

/** The box around fills of one colour, in a band of the card. */
function iconIn(page: PdfPage, at: Point, colour: string, top: number, bottom: number, left = 0, right = 63): Box | undefined {
  const fills = fillsIn(page, at, colour).filter((fill) =>
    fill.y >= top && fill.y + fill.height <= bottom && fill.x >= left && fill.x + fill.width <= right && fill.width < 20);
  if (fills.length === 0) return undefined;
  const [x, y] = [Math.min(...fills.map((f) => f.x)), Math.min(...fills.map((f) => f.y))];
  return { x, y, width: Math.max(...fills.map((f) => f.x + f.width)) - x, height: Math.max(...fills.map((f) => f.y + f.height)) - y };
}

const start = (text: PdfText) => text.x - text.width / 2;

test("icons come before the banner, the type line and badge words", async () => {
  const page = blank.fronts[0];
  const typeIcons: Box[] = [];
  for (const slot of BARS.keys()) {
    const at = corner(slot);
    const texts = inCard(page.texts, at);
    const action = texts.find((text) => /^action$/i.test(text.text.trim()))!;
    const light = iconIn(page, at, WHITE, 33, 38)!;
    assert.ok(light, "action icon in the banner");
    assert.ok(light.height > 1.5 && light.height <= 2.7, `action icon is ${light.height} mm tall`);
    const gap = start(action) - (light.x + light.width);
    assert.equal(iconIn(page, at, WHITE, 4, 10), undefined, "no icon in the title bar");
    assert.ok(gap > 0.5 && gap < 1.7, `action icon is ${gap} mm before its word`);

    const typeLine = texts.find((text) => text.y > 39 && text.y < 44 && text.x < 40)!;
    const ink = iconIn(page, at, INK, 39, 44, 0, 20)!;
    assert.ok(ink, "type line icon");
    assert.ok(ink.height > 1.5 && ink.height <= 2.7, `type icon is ${ink.height} mm tall`);
    const before = start(typeLine) - (ink.x + ink.width);
    assert.ok(before > 0.5 && before < 1.7, `type icon is ${before} mm before the type line`);
    assert.ok(ink.x >= 5 - 0.05, "type icon is inside the zone");
    typeIcons.push(ink);
  }
  const same = (a: Box, b: Box) => Math.abs(a.width - b.width) < 0.05 && Math.abs(a.height - b.height) < 0.05;
  assert.ok(same(typeIcons[0], typeIcons[1]), "both weapons have the weapon icon");
  assert.ok(same(typeIcons[2], typeIcons[3]) && same(typeIcons[2], typeIcons[5]), "evocation spells share an icon");
  assert.ok(!same(typeIcons[2], typeIcons[4]), "abjuration has its own icon");
  assert.ok(!same(typeIcons[0], typeIcons[2]), "weapons and spells differ");

  const special = await printCards(entries(
    spell({ concentration: true, ritual: true }),
    spell({ actionType: undefined, castingTime: "1 minute" }),
  ));
  const [badges] = special.fronts;
  const texts = inCard(badges.texts, corner(0));
  for (const word of ["Concentration", "Ritual"]) {
    const text = texts.find((item) => item.text.trim() === word)!;
    assert.ok(text, word);
    const icon = iconIn(badges, corner(0), INK, text.y - 3, text.y + 1, start(text) - 4, start(text));
    assert.ok(icon && icon.height > 1.2 && icon.height <= 2.7, `${word} badge has an icon`);
  }
  assert.equal(iconIn(badges, corner(1), WHITE, 33, 38), undefined, "a longer casting time has no action icon");
  assert.ok(inCard(badges.texts, corner(1)).some((text) => text.text.includes("1 minute")));
});

test("a card without art shows its type icon, centred, with its word under it", () => {
  const page = blank.fronts[0];
  const sizes: Box[] = [];
  for (const slot of BARS.keys()) {
    const at = corner(slot);
    const icon = iconIn(page, at, INK, 11, 33)!;
    assert.ok(icon && icon.height >= 10, "type icon in the art zone");
    near(icon.x + icon.width / 2, 31.5, 0.5, "centred across");
    const word = inCard(page.texts, at).find((text) => /^(Weapon|Spell)$/.test(text.text))!;
    assert.equal(word.text, slot < 2 ? "Weapon" : "Spell");
    assert.ok(word.y - 0.8 * word.size > icon.y + icon.height, "the word is under the icon");
    sizes.push(icon);
  }
});

/** How far apart two boxes are, 0 if they overlap. */
function distance(a: Box, b: Box): number {
  const dx = Math.max(0, a.x - (b.x + b.width), b.x - (a.x + a.width));
  const dy = Math.max(0, a.y - (b.y + b.height), b.y - (a.y + a.height));
  return Math.hypot(dx, dy);
}

/** Every segment of the frame's gold lines, and the leaves, as boxes. */
function decoration(page: PdfPage, at: Point): Box[] {
  const segments = goldLines(page, at).flatMap(({ line, lineWidth }) => {
    const points = line.closed ? [...line.points, line.points[0]] : line.points;
    return points.slice(1).map((end, i) => {
      const [a, b] = [points[i], end];
      const half = lineWidth / 2;
      const [x, y] = [Math.min(a.x, b.x) - at.x - half, Math.min(a.y, b.y) - at.y - half];
      return { x, y, width: Math.abs(a.x - b.x) + lineWidth, height: Math.abs(a.y - b.y) + lineWidth };
    });
  });
  return [...segments, ...fillsIn(page, at, GOLD).filter(({ width, height }) => width < 1.3 && height < 1.3)];
}

/** Text as its letters' em box, circles, and icons. */
function printed(page: PdfPage, at: Point): Box[] {
  const texts = inCard(page.texts, at).map((text) => ({ x: start(text), y: text.y - 0.8 * text.size, width: text.width, height: text.size }));
  const circles = inCard(page.circles, at).map(({ x, y, width }) => ({ x: x - width / 2, y: y - width / 2, width, height: width }));
  const icons = [...fillsIn(page, at, INK), ...fillsIn(page, at, WHITE)].filter(({ width }) => width < 20);
  return [...texts, ...circles, ...icons];
}

test("decoration stays at least 0.5 mm from every word, circle and icon", () => {
  for (const { fronts, backs } of [blank, filled]) {
    for (const slot of BARS.keys()) {
      for (const [page, at] of [[fronts[0], corner(slot)], [backs[0], backCorner(slot)]] as const) {
        for (const part of decoration(page, at)) {
          for (const thing of printed(page, at)) {
            const gap = distance(part, thing);
            assert.ok(gap >= 0.5, `slot ${slot}: decoration at ${part.x.toFixed(2)}, ${part.y.toFixed(2)} is ${gap.toFixed(2)} mm from something printed`);
          }
        }
      }
    }
  }
});

test("blank slots stay blank, and the frame turns and moves with its back", async () => {
  const one = await printCards(TEST_CARDS.slice(0, 1));
  for (const page of [one.fronts[0], one.backs[0]]) {
    for (let slot = 1; slot < 9; slot++) {
      const at = page === one.fronts[0] ? corner(slot) : backCorner(slot);
      const inside = (box: Box) => box.x > at.x + 0.5 && box.x + box.width < at.x + 62.5 && box.y > at.y + 0.5 && box.y + box.height < at.y + 87.5;
      assert.ok(!page.fills.some(inside) && !page.strokes.some(inside), `slot ${slot} is blank`);
    }
  }

  const short = await printCards(TEST_CARDS.slice(0, 1), { flip: "short" });
  const turned = backCorner(0, "a4", "short");
  assert.ok(has(fillsIn(short.backs[0], turned, BARS[0]), 4, 78, 55, 6), "the title bar is at the bottom of a turned back");

  const moved = await printCards(TEST_CARDS.slice(0, 1), { backDx: 2, backDy: -1 });
  const shifted = { x: backCorner(0).x + 2, y: backCorner(0).y - 1 };
  checkFrame(moved.backs[0], shifted, BARS[0], "back");
});

test("the same deck always gives the same pages", async () => {
  const again = await printCards(TEST_CARDS);
  for (const key of ["fronts", "backs"] as const) {
    const [a, b] = [blank[key][0], again[key][0]];
    assert.deepEqual(b.fills, a.fills);
    assert.deepEqual(b.strokes, a.strokes);
    assert.deepEqual(b.texts, a.texts);
  }
});
