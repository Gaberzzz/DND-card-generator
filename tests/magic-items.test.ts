import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDeck } from "../src/load.ts";

const { deck, cards, errors, warnings } = await loadDeck("decks/magic-items.json");

/** Checks the fields given, and that the rolls are exactly these. */
function has(id: string, { rolls, ...expected }: { rolls: object[]; [field: string]: unknown }) {
  const card = cards.find((entry) => entry.card.id === id)?.card;
  assert.ok(card, id);
  assert.partialDeepStrictEqual(card, expected);
  assert.deepEqual(card.rolls, rolls);
  return card;
}

test("the deck is valid, blank and has the six cards in order", () => {
  assert.deepEqual(errors, []);
  assert.equal(deck?.fill, false);
  assert.deepEqual(cards.map(({ card, qty }) => [card.name, qty]), [
    ["Potion of Healing", 1], ["Wand of Fireballs", 1], ["Staff of Fire", 1],
    ["Cloak of Protection", 1], ["Bag of Holding", 1], ["+1 Longsword", 1],
  ]);
  assert.ok(cards.every(({ card }) => card.type === "magic-item" && card.edition === "2024"));
});

test("each card without art gets a warning", () => {
  assert.equal(warnings.length, 6);
  for (const { field, message } of warnings) {
    assert.equal(field, "art");
    assert.match(message, /none given, so the front shows the type icon and "Magic item" instead\.$/);
  }
});

// The values are from section 9 of specs/008-magic-item-cards/research.md.

test("Potion of Healing", () => {
  const card = has("potion-of-healing", {
    category: "potion", rarity: "common", attunement: false, actionType: "bonus", singleUse: true,
    rolls: [{ kind: "heal", dice: "2d4", formula: [2] }],
  });
  assert.match(card.rules, /2d4 \+ 2/);
});

test("Wand of Fireballs", () => {
  has("wand-of-fireballs", {
    category: "wand", rarity: "rare", attunement: "a spellcaster", actionType: "action", range: "150 ft",
    charges: { max: 7, regain: "Regains 1d6 + 1 charges each day at dawn." },
    rolls: [
      { kind: "save", ability: "DEX", onSuccess: "half", formula: [15] },
      { kind: "damage", dice: "8d6", damageType: "fire" },
    ],
  });
});

test("Staff of Fire", () => {
  const card = has("staff-of-fire", {
    category: "staff", rarity: "very rare", attunement: "a druid, sorcerer, warlock, or wizard", actionType: "action",
    charges: { max: 10, regain: "Regains 1d6 + 4 charges each day at dawn." },
    rolls: [{ kind: "save", ability: "DEX", onSuccess: "half", formula: [8, "PROF", "SPELL"] }],
  });
  assert.match(card.summary, /Burning Hands 1 \(3d6\), Fireball 3 \(8d6\), Wall of Fire 4 \(5d8\)/);
});

test("Cloak of Protection", () => {
  has("cloak-of-protection", { category: "wondrous item", rarity: "uncommon", attunement: true, actionType: null, rolls: [] });
});

test("Bag of Holding", () => {
  const card = has("bag-of-holding", { category: "wondrous item", rarity: "uncommon", attunement: false, actionType: "action", rolls: [] });
  for (const fact of ["500 pounds", "64 cubic feet", "5 pounds", "torn", "inside out", "10 minutes", "Astral Plane"]) {
    assert.ok(card.rules.includes(fact), fact);
  }
});

test("+1 Longsword", () => {
  has("longsword-plus-1", {
    category: "weapon", rarity: "uncommon", attunement: false, actionType: "action", baseWeapon: "longsword",
    rolls: [
      { kind: "attack", formula: ["STR", "PROF", 1] },
      { kind: "damage", dice: "1d8", damageType: "slashing", formula: ["STR", 1] },
    ],
  });
});
