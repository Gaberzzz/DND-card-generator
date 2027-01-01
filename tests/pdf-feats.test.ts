import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { loadDeck } from "../src/load.ts";
import type { Character } from "../src/schema.ts";
import { backCorner, checkBack, checkFront, corner, textsIn } from "./helpers/check-card.ts";
import type { ExpectedFront } from "./helpers/check-card.ts";
import { checkSamePage, near } from "./helpers/check-page.ts";
import { makePictures } from "./helpers/picture.ts";
import { TEST_CARDS, entries, magicItem, printCards } from "./helpers/print-cards.ts";
import type { PdfPage, Point } from "./helpers/read-pdf.ts";
import { EXPECTED } from "./helpers/test-fronts.ts";

const { cards: FEATS } = await loadDeck("decks/feats.json");
const WINE = "#4a0f2a";
const plain = { art: "Feat", rolls: "No roll of its own", circles: 0, footer: "" };

const FRONTS: ExpectedFront[] = [
  {
    ...plain, name: "Alert", banner: "Trigger when you roll Initiative", typeLine: "Origin feat", rolls: "Initiative d20 + DEX + PROF", circles: 1,
    text: "The roll includes your Proficiency Bonus. After rolling, you can swap Initiative with a willing ally. Tip: You can't swap if either of you is Incapacitated.",
  },
  {
    ...plain, name: "Magic Initiate", banner: "Passive always on", typeLine: "Origin feat",
    text: "You know two extra cantrips and one level 1 spell. You can cast that spell once per Long Rest without a spell slot. Tip: Write the spells you pick on your character sheet.",
  },
  {
    ...plain, name: "Grappler", banner: "Trigger when your Unarmed Strike hits", typeLine: "General feat",
    text: "Once per turn, the hit can both deal damage and grapple. You have Advantage on attack rolls against a creature you grapple.",
  },
  {
    ...plain, name: "Archery", banner: "Passive always on", typeLine: "Fighting style feat",
    text: "Add 2 to every attack roll you make with a ranged weapon. Tip: Your weapon cards don't include this bonus.",
  },
  {
    ...plain, name: "Boon of Fate", banner: "Trigger after a d20 roll near you", typeLine: "Epic boon feat", rolls: "Bonus or penalty 2d4 just the dice",
    text: "Whether it succeeds or fails, add 2d4 to the roll or subtract it. It can be your roll or another creature's.",
    footer: "60 ft, once, back on Initiative or a rest",
  },
  {
    ...plain, name: "Boon of the Night Spirit", banner: "Bonus action in Dim Light or Darkness", typeLine: "Epic boon feat",
    text: "Turn Invisible until you act. While you're there, you also resist all damage except Psychic and Radiant.",
  },
];

/** What each back says after its rules. */
const MORE = [
  "", "", "Prerequisite Level 4+, Strength or Dexterity 13+", "Prerequisite Fighting Style feature", "Prerequisite Level 19+", "Prerequisite Level 19+",
];

/** The title bar's colour is a fill 55 × 6 mm, 4 mm in from the card's corner. */
function checkBar(page: PdfPage, at: Point, colour: string) {
  assert.ok(page.fills.some((fill) => fill.colour.toLowerCase() === colour && Math.hypot(fill.x - at.x - 4, fill.y - at.y - 4) < 0.1 &&
    Math.abs(fill.width - 55) < 0.1 && Math.abs(fill.height - 6) < 0.1), `title bar is ${colour}`);
}

test("the six feats, front and back, in a blank deck", async () => {
  const { fronts, backs } = await printCards(FEATS);
  assert.deepEqual([fronts.length, backs.length], [1, 1]);
  FEATS.forEach(({ card }, slot) => {
    checkFront(fronts[0], corner(slot), FRONTS[slot]);
    checkBar(fronts[0], corner(slot), WINE);
    checkBack(backs[0], backCorner(slot), { name: card.name, rules: `${card.rules} ${MORE[slot]}`, id: card.id });
    checkBar(backs[0], backCorner(slot), WINE);
  });
});

test("a filled deck fills Alert's circle, and Archery changes no other card", async () => {
  const character: Character = { modifiers: { DEX: 2 }, proficiency: 2, proficientWeapons: ["shortbow"] };
  const shortbow = TEST_CARDS[1];
  assert.equal(shortbow.card.id, "shortbow");
  const { fronts: [page], backs: [back] } = await printCards([...FEATS, shortbow], {}, undefined, character);
  FRONTS.forEach((expected, slot) => checkFront(page, corner(slot), slot === 0 ? { ...expected, numbers: ["4"] } : expected));
  checkFront(page, corner(6), { ...EXPECTED[1], numbers: ["4", "2"] });
  checkSamePage(back, (await printCards([...FEATS, shortbow])).backs[0]);
});

test("weapons, spells, magic items and feats mix in deck order", async () => {
  const [ring] = entries(magicItem());
  const { fronts: [page], backs: [back] } = await printCards([FEATS[3], TEST_CARDS[0], ring, TEST_CARDS[2], FEATS[0]]);
  for (const [slot, expected] of [[0, FRONTS[3]], [1, EXPECTED[0]], [3, EXPECTED[2]], [4, FRONTS[0]]] as const) checkFront(page, corner(slot), expected);
  assert.ok(textsIn(page, corner(2)).some(({ text }) => text === "Ring"));
  [WINE, "#4f5b66", "#1f2a44", "#a3341f", WINE].forEach((colour, slot) => {
    checkBar(page, corner(slot), colour);
    checkBar(back, backCorner(slot), colour);
  });
});

for (const [paper, width, height] of [["a4", 210, 297], ["letter", 215.9, 279.4]] as const) {
  for (const size of ["standard", "mini"] as const) {
    test(`every feat prints on ${paper} in ${size} size`, async () => {
      const { combined, fronts } = await printCards(FEATS, { paper, size });
      assert.equal(combined.length, 2);
      for (const page of combined) {
        near(page.width, width, 0.2, "page width");
        near(page.height, height, 0.2, "page height");
      }
      const words = fronts[0].texts.map(({ text }) => text).join(" ");
      for (const { typeLine } of FRONTS) assert.ok(words.includes(typeLine), typeLine);
    });
  }
}

test("a picture back has none of a feat's words", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "backs-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const [picture] = await makePictures([{ type: "png", width: 674, height: 969 }]);
  const path = join(folder, "back.png");
  await writeFile(path, picture);
  const { backs: [page] } = await printCards(FEATS, {}, { path, written: "back.png", file: "deck.json" });
  assert.equal(page.pictures.length, 6);
  FEATS.forEach((_, slot) => assert.deepEqual(textsIn(page, backCorner(slot)), []));
});
