import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDeck } from "../src/load.ts";

const { deck, cards, errors, warnings } = await loadDeck("decks/test-cards.json");
const find = (id: string) => {
  const found = cards.find((entry) => entry.card.id === id);
  assert.ok(found, id);
  return found.card;
};
/** Checks only the fields given, at any depth. */
const has = (id: string, expected: object) => assert.partialDeepStrictEqual(find(id), expected);

test("the deck is valid and has one of each card in order", () => {
  assert.deepEqual(errors, []);
  assert.equal(deck?.fill, false);
  assert.deepEqual(cards.map(({ card, qty }) => [card.name, qty]), [
    ["Longsword", 1], ["Shortbow", 1], ["Fire Bolt", 1], ["Burning Hands", 1], ["Cure Wounds", 1], ["Magic Missile", 1],
  ]);
  assert.ok(cards.every(({ card }) => card.edition === "2024" && card.actionType === "action"));
});

test("Burning Hands leaves the save result to its own line", () => {
  assert.equal(find("burning-hands").summary, "Everyone in the cone saves.");
});

test("each card without art gets a warning", () => {
  assert.equal(warnings.length, 4, "all but the two weapons");
  for (const { field, message } of warnings) {
    assert.equal(field, "art");
    assert.match(message, /none given.*"Spell"/);
  }
});

test("Longsword", () => {
  has("longsword", {
    type: "weapon",
    typeLine: "Martial melee weapon",
    range: { normal: 5, long: null },
    properties: ["versatile"],
    altDamage: { label: "Two hands", dice: "1d10" },
    mastery: { name: "Sap" },
  });
  assert.deepEqual(find("longsword").rolls, [
    { kind: "attack", formula: ["STR", "PROF"] },
    { kind: "damage", dice: "1d8", damageType: "slashing", formula: ["STR"] },
  ]);
});

test("Shortbow", () => {
  has("shortbow", {
    type: "weapon",
    typeLine: "Simple ranged weapon",
    range: { normal: 80, long: 320 },
    properties: ["ammunition", "two-handed"],
    mastery: { name: "Vex" },
  });
  assert.match(find("shortbow").rules, /arrow/);
  assert.deepEqual(find("shortbow").rolls, [
    { kind: "attack", formula: ["DEX", "PROF"] },
    { kind: "damage", dice: "1d6", damageType: "piercing", formula: ["DEX"] },
  ]);
});

test("Fire Bolt", () => {
  has("fire-bolt", { type: "spell", typeLine: "Evocation cantrip", level: 0, school: "evocation", range: "120 ft" });
  assert.deepEqual(find("fire-bolt").rolls, [
    { kind: "attack", formula: ["SPELL", "PROF"] },
    { kind: "damage", dice: "1d10", damageType: "fire" },
  ]);
  has("fire-bolt", { scaling: "2d10 at level 5, 3d10 at level 11, 4d10 at level 17" });
});

test("Burning Hands", () => {
  has("burning-hands", {
    type: "spell", typeLine: "Level 1 evocation", level: 1, school: "evocation", range: "Self", area: "15 ft cone",
    scaling: "+1d6 for each slot level above 1",
  });
  assert.deepEqual(find("burning-hands").rolls, [
    { kind: "save", ability: "DEX", onSuccess: "half", formula: [8, "PROF", "SPELL"] },
    { kind: "damage", dice: "3d6", damageType: "fire" },
  ]);
});

test("Cure Wounds", () => {
  has("cure-wounds", {
    type: "spell", typeLine: "Level 1 abjuration", level: 1, school: "abjuration", range: "Touch",
    scaling: "+2d8 for each slot level above 1",
  });
  assert.deepEqual(find("cure-wounds").rolls, [{ kind: "heal", dice: "2d8", formula: ["SPELL"] }]);
});

test("Magic Missile", () => {
  has("magic-missile", {
    type: "spell", typeLine: "Level 1 evocation", level: 1, school: "evocation", range: "120 ft",
    scaling: "+1 dart for each slot level above 1",
  });
  assert.deepEqual(find("magic-missile").rolls, [
    { kind: "auto", dice: "1d4 + 1", damageType: "force", count: 3, countLabel: "darts" },
  ]);
});

test("all four spells share their casting details", () => {
  const spells = cards.map(({ card }) => card).filter((card) => card.type === "spell");
  assert.equal(spells.length, 4);
  for (const { id } of spells) {
    has(id, {
      castingTime: "Action", duration: "Instant", concentration: false, ritual: false,
      components: { v: true, s: true, m: null },
    });
  }
});

test("the cards use every roll kind", () => {
  const kinds = new Set(cards.flatMap(({ card }) => card.rolls.map((roll) => roll.kind)));
  assert.deepEqual([...kinds].sort(), ["attack", "auto", "damage", "heal", "save"]);
});
