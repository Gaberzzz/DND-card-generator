import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDeck } from "../src/load.ts";

const { deck, cards, errors, warnings } = await loadDeck("decks/feats.json");

/** Checks the fields given, that the rolls are exactly these, and that the rules hold these facts. */
function has(id: string, { rolls = [], facts, ...expected }: { rolls?: object[]; facts: string[]; [field: string]: unknown }) {
  const card = cards.find((entry) => entry.card.id === id)?.card;
  assert.ok(card?.type === "feat", id);
  assert.partialDeepStrictEqual(card, expected);
  assert.deepEqual(card.rolls, rolls);
  for (const fact of facts) assert.ok(card.rules.includes(fact), `${id}: ${fact}`);
  return card;
}

test("the deck is valid, blank and has the six cards in order", () => {
  assert.deepEqual(errors, []);
  assert.equal(deck?.fill, false);
  assert.deepEqual(cards.map(({ card, qty }) => [card.name, qty]), [
    ["Alert", 1], ["Magic Initiate", 1], ["Grappler", 1], ["Archery", 1], ["Boon of Fate", 1], ["Boon of the Night Spirit", 1],
  ]);
  assert.ok(cards.every(({ card }) => card.type === "feat" && card.edition === "2024"));
});

test("each card without art gets a warning", () => {
  assert.equal(warnings.length, 5, "all but Archery");
  for (const { field, message } of warnings) {
    assert.equal(field, "art");
    assert.match(message, /none given, so the front shows the type icon and "Feat" instead\.$/);
  }
});

// The values are from section 10 of specs/009-feat-cards/research.md.

test("Alert", () => {
  const card = has("alert", {
    category: "origin", prerequisite: null, actionType: null,
    rolls: [{ kind: "named", heading: "Initiative", dice: "1d20", formula: ["DEX", "PROF"] }],
    facts: ["Proficiency Bonus", "swap", "one willing ally", "same combat", "Incapacitated"],
  });
  assert.match(card.summary, /roll includes your Proficiency Bonus/, "so that nobody adds it twice");
});

test("Magic Initiate", () => {
  has("magic-initiate", {
    category: "origin", prerequisite: null, actionType: null,
    facts: ["two cantrips", "Cleric, Druid, or Wizard", "Intelligence, Wisdom, or Charisma", "level 1 spell", "always have that spell prepared",
      "once without a spell slot", "Long Rest", "gain a new level", "more than once", "different spell list each time"],
  });
});

test("Grappler", () => {
  const card = has("grappler", {
    category: "general", prerequisite: "Level 4+, Strength or Dexterity 13+", actionType: null,
    facts: ["Strength or Dexterity score by 1", "maximum of 20", "Unarmed Strike", "Damage and the Grapple", "once per turn", "Advantage", "your size or smaller"],
  });
  assert.match(card.summary, /Advantage on attack rolls/);
});

test("Archery", () => {
  const card = has("archery", {
    category: "fighting style", prerequisite: "Fighting Style feature", actionType: null,
    facts: ["+2 bonus to attack rolls", "Ranged weapons"],
  });
  assert.match(card.summary, /Add 2 to every attack roll .* ranged weapon/);
});

test("Boon of Fate", () => {
  has("boon-of-fate", {
    category: "epic boon", prerequisite: "Level 19+", actionType: null, range: "60 ft", uses: "Once, back on Initiative or a rest",
    rolls: [{ kind: "named", heading: "Bonus or penalty", dice: "2d4" }],
    facts: ["maximum of 30", "within 60 feet", "D20 Test", "2d4", "bonus or penalty", "roll Initiative or finish a Short or Long Rest"],
  });
});

test("Boon of the Night Spirit", () => {
  has("boon-of-the-night-spirit", {
    category: "epic boon", prerequisite: "Level 19+", actionType: "bonus",
    facts: ["maximum of 30", "Dim Light or Darkness", "Invisible", "as a Bonus Action", "ends on you immediately after", "Resistance to all damage except Psychic and Radiant"],
  });
});
