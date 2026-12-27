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
import { TEST_CARDS, printCards } from "./helpers/print-cards.ts";
import type { PdfPage, Point } from "./helpers/read-pdf.ts";
import { EXPECTED } from "./helpers/test-fronts.ts";

const { cards: ITEMS } = await loadDeck("decks/magic-items.json");
const FIXED = "set by the item";

const FRONTS: ExpectedFront[] = [
  {
    name: "Potion of Healing", action: "Bonus action", art: "Magic item", typeLine: "Potion, common",
    rolls: `Healing 2d4 + 2 ${FIXED}`, circles: 0,
    text: "Drink it, or give it to a creature within 5 ft, to regain Hit Points. Tip: It works on someone at 0 Hit Points.",
    footer: "One use",
  },
  {
    name: "Wand of Fireballs", action: "Action", art: "Attunement Magic item", typeLine: "Wand, rare",
    rolls: `DEX save Fire damage DC 15 8d6 ${FIXED} no bonus`, circles: 0,
    text: "Spend 1 charge to cast Fireball in a 20 ft radius. On a success: half damage. Tip: The blast hits friends too.",
    footer: "150 ft, 7 charges",
  },
  {
    name: "Staff of Fire", action: "Action", art: "Attunement Magic item", typeLine: "Staff, very rare",
    rolls: "DEX save DC 8 + PROF + SPELL", circles: 1,
    text: "Charges per spell: Burning Hands 1 (3d6), Fireball 3 (8d6), Wall of Fire 4 (5d8). On a success: half damage. Tip: You resist Fire damage while you hold it.",
    footer: "10 charges",
  },
  {
    name: "Cloak of Protection", action: "Always on", art: "Attunement Magic item", typeLine: "Wondrous item, uncommon",
    rolls: "No roll needed", circles: 0,
    text: "+1 to your Armor Class and to every saving throw while you wear it.", footer: "",
  },
  {
    name: "Bag of Holding", action: "Action", art: "Magic item", typeLine: "Wondrous item, uncommon",
    rolls: "No roll needed", circles: 0,
    text: "Holds up to 500 lb and 64 cubic feet, but always weighs 5 lb. Tip: Taking an item out uses your action.", footer: "",
  },
  {
    name: "+1 Longsword", action: "Action", art: "Magic item", typeLine: "Weapon, uncommon",
    rolls: "To hit Slashing damage d20 + 1d8 + STR + PROF + 1 STR + 1", circles: 2,
    text: "A magic blade that hits more often and harder. Versatile. Two hands: roll 1d10 instead.", footer: "Melee, 5 ft",
  },
];

/** What each back says after its rules. */
const MORE = [
  "",
  "Needs attunement By a spellcaster. 7 charges Regains 1d6 + 1 charges each day at dawn.",
  "Needs attunement By a druid, sorcerer, warlock, or wizard. 10 charges Regains 1d6 + 4 charges each day at dawn.",
  "Needs attunement Any character can attune to it.",
  "",
  "Only if you have Weapon Mastery Sap: On a hit, the target has Disadvantage on its next attack roll before your next turn starts.",
];

/** The title bar's colour is a fill 55 × 6 mm, 4 mm in from the card's corner. */
function checkBar(page: PdfPage, at: Point, colour: string) {
  assert.ok(page.fills.some((fill) => fill.colour.toLowerCase() === colour && Math.hypot(fill.x - at.x - 4, fill.y - at.y - 4) < 0.1 &&
    Math.abs(fill.width - 55) < 0.1 && Math.abs(fill.height - 6) < 0.1), `title bar is ${colour}`);
}

test("the six magic items, front and back, in a blank deck", async () => {
  const { fronts, backs } = await printCards(ITEMS);
  assert.deepEqual([fronts.length, backs.length], [1, 1]);
  ITEMS.forEach(({ card }, slot) => {
    checkFront(fronts[0], corner(slot), FRONTS[slot]);
    checkBar(fronts[0], corner(slot), "#1f2a44");
    checkBack(backs[0], backCorner(slot), { name: card.name, rules: `${card.rules} ${MORE[slot]}`, id: card.id });
    checkBar(backs[0], backCorner(slot), "#1f2a44");
  });
});

test("a filled deck fills only the numbers that depend on the character", async () => {
  const character: Character = { modifiers: { STR: 3, INT: 3 }, proficiency: 2, spellAbility: "INT", proficientWeapons: ["longsword"] };
  const [trained, untrained] = [
    await printCards(ITEMS, {}, undefined, character),
    await printCards(ITEMS, {}, undefined, { ...character, proficientWeapons: [] }),
  ];
  const numbers = [[], [], ["13"], [], [], ["6", "4"]];
  FRONTS.forEach((expected, slot) => checkFront(trained.fronts[0], corner(slot), { ...expected, numbers: numbers[slot] }));
  checkFront(untrained.fronts[0], corner(5), {
    ...FRONTS[5], rolls: "To hit Slashing damage d20 + 1d8 + STR + 1, not proficient STR + 1", numbers: ["4", "4"],
  });
  checkSamePage(trained.backs[0], (await printCards(ITEMS)).backs[0]);
});

test("weapons, spells and magic items mix in deck order", async () => {
  const { fronts: [page], backs: [back] } = await printCards([ITEMS[5], TEST_CARDS[0], ITEMS[1], TEST_CARDS[2]]);
  [FRONTS[5], EXPECTED[0], FRONTS[1], EXPECTED[2]].forEach((expected, slot) => checkFront(page, corner(slot), expected));
  ["#1f2a44", "#4f5b66", "#1f2a44", "#a3341f"].forEach((colour, slot) => {
    checkBar(page, corner(slot), colour);
    checkBar(back, backCorner(slot), colour);
  });
});

for (const [paper, width, height] of [["a4", 210, 297], ["letter", 215.9, 279.4]] as const) {
  for (const size of ["standard", "mini"] as const) {
    test(`every magic item prints on ${paper} in ${size} size`, async () => {
      const { combined, fronts } = await printCards(ITEMS, { paper, size });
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

test("a picture back has none of a magic item's words", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "backs-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const [picture] = await makePictures([{ type: "png", width: 674, height: 969 }]);
  const path = join(folder, "back.png");
  await writeFile(path, picture);
  const { backs: [page] } = await printCards(ITEMS, {}, { path, written: "back.png", file: "deck.json" });
  assert.equal(page.pictures.length, 6);
  ITEMS.forEach((_, slot) => assert.deepEqual(textsIn(page, backCorner(slot)), []));
});
