import assert from "node:assert/strict";
import { test } from "node:test";
import type { Character } from "../src/schema.ts";
import { checkFront, corner } from "./helpers/check-card.ts";
import type { ExpectedFront } from "./helpers/check-card.ts";
import { checkSamePage, near } from "./helpers/check-page.ts";
import { TEST_CARDS, printCards, weapon } from "./helpers/print-cards.ts";
import { EXPECTED } from "./helpers/test-fronts.ts";

const WIZARD: Character = {
  modifiers: { STR: -1, DEX: 2, CON: 1, INT: 3, WIS: 1, CHA: 0 },
  proficiency: 2,
  spellAbility: "INT",
  proficientWeapons: ["shortbow"],
};

/** The starter wizard's fronts, from the table in specs/005-filled-decks/research.md section 7. */
const [longsword, shortbow, fireBolt, burningHands, cureWounds, magicMissile] = EXPECTED;
const FILLED: ExpectedFront[] = [
  { ...longsword, rolls: "To hit Slashing damage d20 + 1d8 + STR, not proficient STR", numbers: ["−1", "−1"] },
  { ...shortbow, numbers: ["4", "2"] },
  { ...fireBolt, numbers: ["5"] },
  { ...burningHands, numbers: ["13"] },
  { ...cureWounds, numbers: ["3"] },
  magicMissile,
];

const sorted = <T extends { x: number; y: number }>(items: T[]) => items.toSorted((a, b) => a.y - b.y || a.x - b.x);

test("the starter wizard's circles hold its totals, and a blank deck's stay empty", async () => {
  const filled = await printCards(TEST_CARDS, {}, undefined, WIZARD);
  FILLED.forEach((expected, slot) => checkFront(filled.fronts[0], corner(slot), expected));

  const blank = await printCards(TEST_CARDS);
  EXPECTED.forEach((expected, slot) => checkFront(blank.fronts[0], corner(slot), expected));

  // Every filled circle is where the empty one was, negative totals included.
  const [before, after] = [sorted(blank.fronts[0].circles), sorted(filled.fronts[0].circles)];
  assert.equal(after.length, before.length);
  after.forEach((circle, i) => {
    near(circle.x, before[i].x, 0.1, `circle ${i + 1} across`);
    near(circle.y, before[i].y, 0.1, `circle ${i + 1} down`);
  });

  // Backs don't change with the character.
  checkSamePage(filled.backs[0], blank.backs[0]);
});

test("every copy of a card prints the same number", async () => {
  const [, { card }] = TEST_CARDS;
  const { fronts: [page] } = await printCards([{ card, qty: 3, file: "cards/weapons/shortbow.json" }], {}, undefined, WIZARD);
  for (const slot of [0, 1, 2]) checkFront(page, corner(slot), FILLED[1]);
});

test("numbers land on the right fronts on Letter paper with a short-edge flip", async () => {
  const { fronts: [page] } = await printCards(TEST_CARDS, { paper: "letter", flip: "short" }, undefined, WIZARD);
  const letterCorner = (slot: number) => ({ x: 13.45 + 63 * (slot % 3), y: 7.7 + 88 * Math.floor(slot / 3) });
  FILLED.forEach((expected, slot) => checkFront(page, letterCorner(slot), expected));
});

test("a weapon the character is proficient with adds PROF", async () => {
  const both = { ...WIZARD, proficientWeapons: ["shortbow", "longsword"] };
  const { fronts: [page] } = await printCards(TEST_CARDS.slice(0, 2), {}, undefined, both);
  checkFront(page, corner(0), { ...longsword, numbers: ["1", "−1"] });
  checkFront(page, corner(1), FILLED[1]);
});

test("the longest single-ability label for a weapon the character isn't proficient with fits", async () => {
  const club = weapon({
    id: "club", name: "Club",
    rolls: [{ kind: "attack", formula: ["FINESSE", "PROF"] }, { kind: "damage", dice: "1d4", damageType: "bludgeoning", formula: ["FINESSE"] }],
  });
  const { fronts: [page] } = await printCards([{ card: club, qty: 1, file: "cards/weapons/club.json" }], {}, undefined, WIZARD);
  checkFront(page, corner(0), {
    ...longsword, name: "Club", numbers: ["2", "2"],
    rolls: "To hit Bludgeoning damage d20 + 1d4 + higher STR/DEX, not proficient higher STR/DEX",
  });
});
