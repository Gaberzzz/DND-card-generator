// The ability banner, read from printed PDFs. The numbers are written out again from
// specs/011-ability-banner/contracts/banner.md, so a mistake in the CSS can't hide.

import assert from "node:assert/strict";
import { glob, readFile } from "node:fs/promises";
import { test } from "node:test";
import { checkCard } from "../src/schema.ts";
import type { Card } from "../src/schema.ts";
import { corner, textsIn } from "./helpers/check-card.ts";
import { near } from "./helpers/check-page.ts";
import { classFeature, entries, feat, magicItem, printCards, spell, weapon } from "./helpers/print-cards.ts";
import type { Box, PdfPage, PdfText, Point } from "./helpers/read-pdf.ts";

const INK = "#2b2118";
const WHITE = "#ffffff";
const GOLD = "#b08d3c";
const SMALL = 7 * (25.4 / 72);
const miniCorner = (slot: number): Point => ({ x: 10.5 + 47.25 * (slot % 4), y: 16.5 + 66 * Math.floor(slot / 4) });

type Expected = { kind: "active" | "triggered" | "passive"; words: string; condition?: string; icon: boolean };
const none = { actionType: null } as const;
/** One card of every sort. The summaries repeat the banner's words, to compare bold and regular letters. */
const SHEET: [Card, Expected][] = [
  [weapon({ summary: "Action" }), { kind: "active", words: "Action", icon: true }],
  [spell({ actionType: "bonus", condition: "right after a melee hit", summary: "Bonus action\nright after a melee hit" }),
    { kind: "active", words: "Bonus action", condition: "right after a melee hit", icon: true }],
  [spell({ actionType: "reaction", condition: "when you see a creature cast a spell", summary: "Reaction\nwhen you see a creature cast a spell" }),
    { kind: "triggered", words: "Reaction", condition: "when you see a creature cast a spell", icon: true }],
  [classFeature({ ...none, abilityKind: "triggered", condition: "when your attack hits", uses: "Once per turn", summary: "Trigger\nwhen your attack hits" }),
    { kind: "triggered", words: "Trigger", condition: "when your attack hits", icon: true }],
  [feat({ ...none, abilityKind: "passive", condition: "while you wear no armor", summary: "Passive\nwhile you wear no armor" }),
    { kind: "passive", words: "Passive", condition: "while you wear no armor", icon: true }],
  [magicItem({ ...none, abilityKind: "passive", summary: "Passive\nalways on" }), { kind: "passive", words: "Passive", condition: "always on", icon: true }],
  [spell({ actionType: undefined, castingTime: "1 minute", summary: "1 minute" }), { kind: "active", words: "1 minute", icon: false }],
];

const left = ({ x, width }: PdfText) => x - width / 2;
const right = ({ x, width }: PdfText) => x + width / 2;

/** Checks the banner of the card at `at`. Everything is scaled back to a standard card's millimetres first. */
function checkBanner(page: PdfPage, at: Point, { kind, words, condition, icon }: Expected, scale = 1) {
  const size = <T extends Box>(box: T): T => ({ ...box, x: (box.x - at.x) / scale, y: (box.y - at.y) / scale, width: box.width / scale, height: box.height / scale });
  const inBanner = ({ x, y, height }: { x: number; y: number; height: number }) => x > 4.9 && x < 58.1 && y > 32.9 && y + height < 38.1;
  const texts = page.texts.map((text) => ({ ...text, x: (text.x - at.x) / scale, y: (text.y - at.y) / scale, width: text.width / scale, size: text.size / scale }))
    .filter(({ x, y }) => x > 0 && x < 63 && y > 0 && y < 88);
  const fills = page.fills.map(size).filter(inBanner);
  const is = (box: Box, x: number, y: number, width: number, height: number, what: string) => {
    for (const [actual, wanted] of [[box.x, x], [box.y, y], [box.width, width], [box.height, height]]) near(actual, wanted, 0.12, what);
  };

  const line = texts.filter(({ y }) => y > 33 && y < 38).toSorted((a, b) => a.x - b.x);
  assert.deepEqual(line.map(({ text }) => text), condition === undefined ? [words] : [words, condition]);
  const [tag, rest] = line;
  for (const text of line) {
    near(text.size, SMALL, 0.02, `"${text.text}" is 7 pt`);
    near(text.y, tag.y, 0.01, "on one line");
  }
  const tagEnd = right(tag) + 1.2;
  if (rest) {
    near(left(rest), tagEnd + 1.2, 0.15, "the condition starts 1.2 mm after the tag");
    assert.ok(right(rest) <= 57.05, `the condition ends at ${right(rest)}`);
  }
  // The same words in the summary are regular.
  const summary = texts.filter(({ y }) => y > 62 && y < 78);
  const regular = (text: PdfText) => summary.find((other) => other.text === text.text)!;
  assert.ok(tag.width > regular(tag).width * 1.02, "the words are bold");
  if (rest) near(rest.width, regular(rest).width, 0.05, "the condition is regular");

  const boxes = fills.filter(({ height }) => height > 3);
  const colours = boxes.map(({ colour }) => colour.toLowerCase());
  const edges = page.strokes.map(size).filter(inBanner);
  if (kind === "active") {
    assert.deepEqual([colours, edges.length], [[INK], 0], "one solid fill with no edge");
    is(boxes[0], 5, 33, 53, 5, "banner");
  } else {
    const [width, colour] = kind === "triggered" ? [0.3, INK] : [0.2, GOLD];
    assert.equal(edges.length, 1);
    is(edges[0], 5 + width / 2, 33 + width / 2, 53 - width, 5 - width, "edge");
    near(edges[0].outline / scale, width, 0.02, "edge width");
    assert.equal(edges[0].colour.toLowerCase(), colour);
    if (kind === "passive") assert.deepEqual(boxes, [], "the parchment shows through");
    else {
      assert.deepEqual(colours, [WHITE, INK], "a dark tag on white");
      is(boxes[0], 5, 33, 53, 5, "banner");
      is(boxes[1], 5.3, 33.3, tagEnd - 5.3, 4.4, "tag");
    }
  }

  const light = kind !== "passive";
  const colourAt = (text: PdfText) => page.textColours.find(({ x, y }) =>
    Math.abs((x - at.x) / scale - left(text)) < 0.3 && Math.abs((y - at.y) / scale - text.y) < 0.1)?.colour.toLowerCase();
  assert.equal(colourAt(tag), light ? WHITE : INK, "colour of the words");
  if (rest) assert.equal(colourAt(rest), kind === "active" ? WHITE : INK, "colour of the condition");

  const drawing = fills.filter(({ height }) => height <= 3);
  near(left(tag), icon ? 9.6 : 6.2, 0.1, "where the words start");
  assert.equal(drawing.length > 0, icon, "icon");
  for (const shape of drawing) {
    assert.equal(shape.colour.toLowerCase(), light ? WHITE : INK, "colour of the icon");
    assert.ok(shape.x >= 6.15 && shape.x + shape.width <= 8.85 && shape.height <= 2.65, "the icon is 2.6 mm at most, 0.8 mm before the words");
  }
}

test("each kind has its own banner, in standard and mini size", async () => {
  const cards = entries(...SHEET.map(([card]) => card));
  const [standard, mini] = [await printCards(cards), await printCards(cards, { size: "mini" })];
  for (const [slot, [, expected]] of SHEET.entries()) {
    checkBanner(standard.fronts[0], corner(slot), expected);
    checkBanner(mini.fronts[0], miniCorner(slot), expected, 0.75);
  }
  const words = standard.fronts[0].texts.map(({ text }) => text).join("\n");
  assert.doesNotMatch(words, /no action/i);
  assert.equal(words.match(/always on/gi)?.length, 2, "only on the passive card without a condition, and in its summary");
});

test("the supplied cards that give a kind or condition print it on one line", async () => {
  const WORDS = { action: "Action", bonus: "Bonus action", reaction: "Reaction" };
  const cards: Card[] = [];
  for await (const file of glob("cards/*/*.json")) {
    const { value } = checkCard(JSON.parse(await readFile(file, "utf8")));
    if ("abilityKind" in value! || "condition" in value!) cards.push(value!);
  }
  assert.equal(cards.length, 46);
  const { fronts } = await printCards(entries(...cards));
  for (const [i, card] of cards.entries()) {
    const kind = "abilityKind" in card ? card.abilityKind : undefined;
    const words = card.actionType ? WORDS[card.actionType] : kind === "triggered" ? "Trigger" : "Passive";
    const banner = textsIn(fronts[Math.floor(i / 9)], corner(i % 9)).filter(({ y }) => y > 33 && y < 38).toSorted((a, b) => a.x - b.x);
    assert.deepEqual(banner.map(({ text }) => text), [words, card.condition ?? "always on"], card.name);
    near(banner[0].y, banner[1].y, 0.01, card.name);
  }
});
