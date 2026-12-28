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

const { cards: FEATURES } = await loadDeck("decks/class-features.json");
const { cards: FEATS } = await loadDeck("decks/feats.json");
const INDIGO = "#28104a";
const plain = { art: "Class feature", rolls: "No roll of its own", circles: 0, footer: "" };

const FRONTS: ExpectedFront[] = [
  {
    ...plain, name: "Rage", action: "Bonus action", typeLine: "Level 1 Barbarian",
    text: "Resistance to Bludgeoning, Piercing and Slashing damage. Advantage on Strength checks and saves. Bonus damage on Strength attacks. No spells. " +
      "By level: Damage +2, +3 at 9, +4 at 16. Uses 2, 3 at 3, 4 at 6, 5 at 12, 6 at 17.",
    footer: "2 uses, one back on a Short Rest",
  },
  {
    ...plain, name: "Sneak Attack", action: "No action", typeLine: "Level 1 Rogue", rolls: "Extra damage 1d6 just the dice",
    text: "Once per turn, add to a hit with a Finesse or Ranged weapon if you have Advantage, or an ally is next to the target and you lack Disadvantage. " +
      "By level: +1d6 at every odd Rogue level: 2d6 at 3, 3d6 at 5 … 10d6 at 19.",
    footer: "Once per turn",
  },
  {
    ...plain, name: "Second Wind", action: "Bonus action", typeLine: "Level 1 Fighter", rolls: "Healing 1d10 + FIGHTER LEVEL", circles: 1,
    text: "Draw on your stamina to regain Hit Points. By level: 3 uses at 4, 4 uses at 10.",
    footer: "2 uses, one back on a Short Rest",
  },
  {
    ...plain, name: "Bardic Inspiration", action: "Bonus action", typeLine: "Level 1 Bard", rolls: "Inspiration die 1d6 just the dice",
    text: "Give a creature who can see or hear you your die. Within the next hour, it can roll the die and add it to a d20 Test it fails. " +
      "By level: d8 at 5, d10 at 10, d12 at 15.",
    footer: "60 ft, uses equal to CHA modifier, min 1, per Long Rest",
  },
  {
    ...plain, name: "Uncanny Dodge", action: "Reaction", typeLine: "Level 5 Rogue",
    text: "When an attacker you can see hits you with an attack roll, halve the attack's damage against you.",
  },
  {
    ...plain, name: "Improved Critical", action: "Always on", typeLine: "Level 3 Fighter, Champion",
    text: "Your attack rolls with weapons and Unarmed Strikes score a Critical Hit on a 19 or 20 on the d20. Tip: Your weapon cards don't show this.",
  },
];

/** The title bar's colour is a fill 55 × 6 mm, 4 mm in from the card's corner. */
function checkBar(page: PdfPage, at: Point, colour: string) {
  assert.ok(page.fills.some((fill) => fill.colour.toLowerCase() === colour && Math.hypot(fill.x - at.x - 4, fill.y - at.y - 4) < 0.1 &&
    Math.abs(fill.width - 55) < 0.1 && Math.abs(fill.height - 6) < 0.1), `title bar is ${colour}`);
}

test("the six class features, front and back, in a blank deck", async () => {
  assert.deepEqual(FEATURES.map(({ card }) => card.name), FRONTS.map(({ name }) => name));
  const { fronts, backs } = await printCards(FEATURES);
  assert.deepEqual([fronts.length, backs.length], [1, 1]);
  FEATURES.forEach(({ card }, slot) => {
    checkFront(fronts[0], corner(slot), FRONTS[slot]);
    checkBar(fronts[0], corner(slot), INDIGO);
    const scaling = card.type === "class-feature" && card.scaling !== undefined ? ` By level ${card.scaling}` : "";
    checkBack(backs[0], backCorner(slot), { name: card.name, rules: `${card.rules}${scaling}`, id: card.id });
    checkBar(backs[0], backCorner(slot), INDIGO);
  });
});

test("a filled deck fills Second Wind's circle with the Fighter level, and changes nothing else", async () => {
  const character: Character = { classLevels: { fighter: 3, rogue: 2 } };
  const { fronts: [page], backs: [back] } = await printCards(FEATURES, {}, undefined, character);
  FRONTS.forEach((expected, slot) => checkFront(page, corner(slot), slot === 2 ? { ...expected, numbers: ["3"] } : expected));
  checkSamePage(back, (await printCards(FEATURES)).backs[0]);
});

test("a filled deck of class features with no circles needs no character", async () => {
  const { fronts: [page] } = await printCards([FEATURES[0], FEATURES[4], FEATURES[5]], {}, undefined, {});
  [0, 4, 5].forEach((card, slot) => checkFront(page, corner(slot), FRONTS[card]));
});

test("weapons, spells, magic items, feats and class features mix in deck order", async () => {
  const [ring] = entries(magicItem());
  const { fronts: [page], backs: [back] } = await printCards([FEATURES[5], TEST_CARDS[0], ring, TEST_CARDS[2], FEATS[3], FEATURES[2]]);
  for (const [slot, expected] of [[0, FRONTS[5]], [1, EXPECTED[0]], [3, EXPECTED[2]], [5, FRONTS[2]]] as const) checkFront(page, corner(slot), expected);
  assert.ok(textsIn(page, corner(2)).some(({ text }) => text === "Ring"));
  assert.ok(textsIn(page, corner(4)).some(({ text }) => text === "Archery"));
  [INDIGO, "#4f5b66", "#1f2a44", "#a3341f", "#4a0f2a", INDIGO].forEach((colour, slot) => {
    checkBar(page, corner(slot), colour);
    checkBar(back, backCorner(slot), colour);
  });
});

for (const [paper, width, height] of [["a4", 210, 297], ["letter", 215.9, 279.4]] as const) {
  for (const size of ["standard", "mini"] as const) {
    test(`every class feature prints on ${paper} in ${size} size`, async () => {
      const { combined, fronts } = await printCards(FEATURES, { paper, size });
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

test("a picture back has none of a class feature's words", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "backs-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const [picture] = await makePictures([{ type: "png", width: 674, height: 969 }]);
  const path = join(folder, "back.png");
  await writeFile(path, picture);
  const { backs: [page] } = await printCards(FEATURES, {}, { path, written: "back.png", file: "deck.json" });
  assert.equal(page.pictures.length, 6);
  FEATURES.forEach((_, slot) => assert.deepEqual(textsIn(page, backCorner(slot)), []));
});
