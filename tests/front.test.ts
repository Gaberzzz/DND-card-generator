import assert from "node:assert/strict";
import { test } from "node:test";
import { describeFront } from "../src/front.ts";
import type { Character, Roll, Term } from "../src/schema.ts";
import { TEST_CARDS, spell, weapon } from "./helpers/print-cards.ts";

const roll = (value: Roll) => describeFront(spell({ rolls: [value] })).rolls[0];
const label = (...formula: Term[]) => roll({ kind: "attack", formula }).label;

test("the six test cards", () => {
  const d20 = { before: "", dice: "d20", circle: true, after: "" };
  const plain = { before: "", circle: false, after: "" };
  const spellCard = { badges: [], artLabel: "Spell" };
  assert.deepEqual(TEST_CARDS.map(({ card }) => describeFront(card)), [
    {
      name: "Longsword", action: ["Action"], badges: [], artLabel: "Weapon", typeLine: "Martial melee weapon",
      rolls: [
        { heading: "To hit", ...d20, label: "STR + PROF" },
        { heading: "Slashing damage", before: "", dice: "1d8", circle: true, after: "", label: "STR" },
      ],
      text: ["A reliable blade for one or two hands.", "Versatile.", "Two hands: roll 1d10 instead."],
      footer: "Melee, 5 ft",
      look: { bar: "weapon", typeIcon: "weapon", actionIcon: "action" },
    },
    {
      name: "Shortbow", action: ["Action"], badges: [], artLabel: "Weapon", typeLine: "Simple ranged weapon",
      rolls: [
        { heading: "To hit", ...d20, label: "DEX + PROF" },
        { heading: "Piercing damage", before: "", dice: "1d6", circle: true, after: "", label: "DEX" },
      ],
      text: ["A light bow for hitting targets from a distance.", "Ammunition, two-handed.", "Tip: Each attack uses one arrow."],
      footer: "Ranged, 80/320 ft",
      look: { bar: "weapon", typeIcon: "weapon", actionIcon: "action" },
    },
    {
      name: "Fire Bolt", action: ["Cantrip,", "action"], ...spellCard, typeLine: "Evocation cantrip",
      rolls: [
        { heading: "To hit", ...d20, label: "SPELL + PROF" },
        { heading: "Fire damage", ...plain, dice: "1d10", label: "no bonus" },
      ],
      text: ["Fire damage to one target.", "Tip: Costs no spell slot."],
      footer: "120 ft, instant",
      look: { bar: "evocation", typeIcon: "evocation", actionIcon: "action" },
    },
    {
      name: "Burning Hands", action: ["Level 1,", "action"], ...spellCard, typeLine: "Level 1 evocation",
      rolls: [
        { heading: "DEX save", before: "", dice: "DC", circle: true, after: "", label: "8 + PROF + SPELL" },
        { heading: "Fire damage", ...plain, dice: "3d6", label: "no bonus" },
      ],
      text: ["Everyone in the cone saves.", "On a success: half damage.", "Tip: The cone hits friends too."],
      footer: "Self, 15 ft cone, instant",
      look: { bar: "evocation", typeIcon: "evocation", actionIcon: "action" },
    },
    {
      name: "Cure Wounds", action: ["Level 1,", "action"], ...spellCard, typeLine: "Level 1 abjuration",
      rolls: [{ heading: "Healing", before: "", dice: "2d8", circle: true, after: "", label: "SPELL" }],
      text: ["Heal one creature you touch.", "Tip: You can heal yourself."],
      footer: "Touch, instant",
      look: { bar: "abjuration", typeIcon: "abjuration", actionIcon: "action" },
    },
    {
      name: "Magic Missile", action: ["Level 1,", "action"], ...spellCard, typeLine: "Level 1 evocation",
      rolls: [{ heading: "Force damage", before: "3 darts,", dice: "1d4 + 1", circle: false, after: "each", label: "always hits" }],
      text: ["Three darts that always hit.", "Tip: Split the darts, or aim them all at one target."],
      footer: "120 ft, instant",
      look: { bar: "evocation", typeIcon: "evocation", actionIcon: "action" },
    },
  ]);
});

test("formula labels", () => {
  assert.equal(label("STR", -1), "STR − 1");
  assert.equal(label(-1, "STR", 2), "−1 + STR + 2");
  assert.equal(label("FINESSE", "PROF"), "higher STR/DEX + PROF");
});

test("a count goes around the dice", () => {
  const rays = { count: 3, countLabel: "rays" };
  assert.deepEqual(roll({ kind: "damage", dice: "2d6", damageType: "fire", ...rays }), {
    heading: "Fire damage", before: "3 rays,", dice: "2d6", circle: false, after: "each", label: "no bonus",
  });
  assert.deepEqual(roll({ kind: "heal", dice: "1d4", formula: ["SPELL"], count: 2, countLabel: "berries" }), {
    heading: "Healing", before: "2 berries,", dice: "1d4", circle: true, after: "each", label: "SPELL",
  });
});

test("action types and casting times", () => {
  const { actionType, ...slow } = spell({ level: 3 });
  assert.deepEqual(describeFront(weapon({ actionType: "bonus" })).action, ["Bonus action"]);
  assert.deepEqual(describeFront(weapon({ actionType: "reaction" })).action, ["Reaction"]);
  assert.deepEqual(describeFront(spell({ actionType: "bonus" })).action, ["Cantrip,", "bonus action"]);
  assert.deepEqual(describeFront({ ...slow, castingTime: "1 minute" } as typeof slow & { type: "spell" } as never).action, ["Level 3,", "1 minute"]);
  assert.deepEqual(describeFront({ ...slow, castingTime: "One hour" } as never).action, ["Level 3,", "one hour"]);
});

test("badges, footers and text lines", () => {
  assert.deepEqual(describeFront(spell({ concentration: true })).badges, ["Concentration"]);
  assert.deepEqual(describeFront(spell({ ritual: true })).badges, ["Ritual"]);
  assert.deepEqual(describeFront(spell({ concentration: true, ritual: true })).badges, ["Concentration", "Ritual"]);
  assert.equal(describeFront(weapon({ range: { normal: 10, long: null }, properties: ["reach"] })).footer, "Melee, 10 ft");
  assert.equal(describeFront(weapon({ range: { normal: 20, long: 60 }, properties: ["thrown"] })).footer, "Thrown, 20/60 ft");
  assert.deepEqual(describeFront(weapon({ properties: [], altDamage: undefined })).text, ["A reliable blade for one or two hands."]);
  const save = spell({ tip: undefined, rolls: [{ kind: "save", ability: "WIS", onSuccess: "none", formula: [8] }] });
  assert.deepEqual(describeFront(save).text, ["Fire damage to one target.", "On a success: no effect."]);
  assert.deepEqual(describeFront(spell({ rolls: [] })).rolls, []);
});

// Filled decks

const WIZARD: Character = {
  modifiers: { STR: -1, DEX: 2, CON: 1, INT: 3, WIS: 1, CHA: 0 },
  proficiency: 2,
  spellAbility: "INT",
  proficientWeapons: ["shortbow"],
};

test("without a character, no roll has a number", () => {
  for (const { card } of TEST_CARDS) {
    assert.ok(describeFront(card).rolls.every((shown) => !("number" in shown)), card.name);
  }
});

test("the starter wizard's numbers", () => {
  const numbers = TEST_CARDS.map(({ card }) => describeFront(card, WIZARD).rolls.map((shown) => shown.number));
  assert.deepEqual(numbers, [
    ["−1", "−1"],
    ["4", "2"],
    ["5", undefined],
    ["13", undefined],
    ["3"],
    [undefined],
  ]);
  const noCircle = TEST_CARDS.flatMap(({ card }) => describeFront(card, WIZARD).rolls.filter((shown) => !shown.circle));
  assert.ok(noCircle.every((shown) => !("number" in shown)));
});

test("zero, negative and save numbers", () => {
  const filled = (value: Roll) => describeFront(spell({ rolls: [value] }), WIZARD).rolls[0];
  assert.equal(filled({ kind: "attack", formula: ["STR", 1] }).number, "0");
  assert.equal(filled({ kind: "attack", formula: ["STR", -4] }).number, "−5");
  assert.equal(filled({ kind: "attack", formula: [12] }).number, "12");
  assert.deepEqual(filled({ kind: "save", ability: "WIS", onSuccess: "none", formula: [8, "PROF", "SPELL"] }), {
    heading: "WIS save", before: "", dice: "DC", circle: true, after: "", number: "13", label: "8 + PROF + SPELL",
  });
});

test("labels say when a weapon's number leaves out PROF", () => {
  const attack = (card: ReturnType<typeof weapon>, ...formula: Term[]) =>
    describeFront({ ...card, rolls: [{ kind: "attack", formula }] } as typeof card, WIZARD).rolls[0];
  const longsword = weapon();
  const shortbow = weapon({ id: "shortbow" });
  assert.equal(attack(longsword, "STR", "PROF").label, "STR, not proficient");
  assert.equal(attack(longsword, "FINESSE", "PROF").label, "higher STR/DEX, not proficient");
  assert.equal(attack(longsword, "PROF").label, "not proficient");
  assert.equal(attack(longsword, "STR", "PROF", 1).label, "STR + 1, not proficient");
  assert.equal(attack(longsword, "STR").label, "STR");
  assert.equal(attack(shortbow, "DEX", "PROF").label, "DEX + PROF");
  assert.equal(describeFront(spell(), WIZARD).rolls[0].label, "SPELL + PROF");
  assert.equal(describeFront(longsword).rolls[0].label, "STR + PROF", "a blank deck is unchanged");
  assert.deepEqual(describeFront(longsword, WIZARD).rolls.map((shown) => shown.label), ["STR, not proficient", "STR"]);
});
