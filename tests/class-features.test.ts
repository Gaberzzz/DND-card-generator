import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDeck } from "../src/load.ts";

const { deck, cards, errors, warnings } = await loadDeck("decks/class-features.json");

/** Checks the fields given, that the rolls are exactly these, and that the rules hold these facts. */
function has(id: string, { rolls = [], facts, ...expected }: { rolls?: object[]; facts: string[]; [field: string]: unknown }) {
  const card = cards.find((entry) => entry.card.id === id)?.card;
  assert.ok(card?.type === "class-feature", id);
  assert.partialDeepStrictEqual(card, expected);
  assert.deepEqual(card.rolls, rolls);
  for (const fact of facts) assert.ok(card.rules.includes(fact), `${id}: ${fact}`);
  return card;
}

const NAMES = ["Rage", "Sneak Attack", "Second Wind", "Bardic Inspiration", "Uncanny Dodge", "Improved Critical"];

test("the deck is valid, blank and has the six cards in order", () => {
  assert.deepEqual(errors, []);
  assert.equal(deck?.fill, false);
  assert.deepEqual(cards.map(({ card, qty }) => [card.name, qty]), NAMES.map((name) => [name, 1]));
  assert.ok(cards.every(({ card }) => card.type === "class-feature" && card.edition === "2024"));
});

test("each card without art gets a warning", () => {
  assert.equal(warnings.length, cards.length - 1, "all but Sneak Attack");
  for (const { field, message } of warnings) {
    assert.equal(field, "art");
    assert.match(message, /none given, so the front shows the type icon and "Class feature" instead\.$/);
  }
});

// The values are from section 11 of specs/010-class-feature-cards/research.md.

test("Rage", () => {
  const card = has("rage", {
    class: "barbarian", subclass: null, level: 1, actionType: "bonus", uses: "2 uses, one back on a Short Rest",
    facts: ["Bonus Action", "Heavy armor", "Short Rest", "Long Rest", "Resistance to Bludgeoning, Piercing and Slashing damage",
      "Strength", "Unarmed Strike", "Advantage on Strength checks and Strength saving throws", "Concentration", "cast spells",
      "end of your next turn", "Incapacitated", "10 minutes"],
  });
  assert.match(card.scaling ?? "", /\+2, \+3 at 9, \+4 at 16/);
  assert.match(card.scaling ?? "", /3 at 3, 4 at 6, 5 at 12, 6 at 17/);
});

test("Uncanny Dodge", () => {
  const card = has("uncanny-dodge", {
    class: "rogue", subclass: null, level: 5, actionType: "reaction",
    facts: ["attacker that you can see", "Reaction", "halve the attack's damage", "round down"],
  });
  assert.equal(card.uses, undefined);
});

test("Improved Critical", () => {
  const card = has("improved-critical", {
    class: "fighter", subclass: "Champion", level: 3, actionType: null,
    facts: ["weapons and Unarmed Strikes", "Critical Hit", "19 or 20"],
  });
  assert.equal(card.uses, undefined);
  assert.match(card.summary, /weapons and Unarmed Strikes .*Critical Hit on a 19 or 20/, "it names the roll it changes");
});

test("Sneak Attack", () => {
  const card = has("sneak-attack", {
    class: "rogue", subclass: null, level: 1, actionType: null, uses: "Once per turn",
    scaling: "+1d6 at every odd Rogue level: 2d6 at 3, 3d6 at 5 … 10d6 at 19.",
    rolls: [{ kind: "named", heading: "Extra damage", dice: "1d6" }],
    facts: ["Once per turn", "extra 1d6 damage", "Advantage", "Finesse or a Ranged weapon", "same as the weapon's type",
      "within 5 feet of the target", "Incapacitated", "Disadvantage"],
  });
  assert.match(card.summary, /^Once per turn/);
});

test("Second Wind", () => {
  has("second-wind", {
    class: "fighter", subclass: null, level: 1, actionType: "bonus", uses: "2 uses, one back on a Short Rest",
    scaling: "3 uses at 4, 4 uses at 10.",
    rolls: [{ kind: "heal", dice: "1d10", formula: ["LEVEL"] }],
    facts: ["Bonus Action", "1d10 plus your Fighter level", "twice", "Short Rest", "Long Rest"],
  });
});

test("Bardic Inspiration", () => {
  const card = has("bardic-inspiration", {
    class: "bard", subclass: null, level: 1, actionType: "bonus", range: "60 ft",
    uses: "uses equal to CHA modifier, min 1, per Long Rest", scaling: "d8 at 5, d10 at 10, d12 at 15.",
    rolls: [{ kind: "named", heading: "Inspiration die", dice: "1d6" }],
    facts: ["d6", "Bonus Action", "within 60 feet", "see or hear you", "only one Bardic Inspiration die at a time",
      "next hour", "fails a D20 Test", "Charisma modifier (minimum of once)", "Long Rest"],
  });
  assert.ok(!card.rules.includes("Short Rest"), "Font of Inspiration is a card of its own");
});

test("the character decks' cards give their numbers at level 3", async () => {
  const find = async (name: string, id: string) => {
    const card = (await loadDeck(`decks/${name}.json`)).cards.find((entry) => entry.card.id === id)?.card;
    assert.ok(card?.type === "class-feature", id);
    return card;
  };
  const sneak = await find("darius", "sneak-attack-level-3");
  assert.deepEqual(sneak.rolls, [{ kind: "named", heading: "Extra damage at level 3", dice: "2d6" }]);
  assert.match(sneak.rules, /extra 2d6 damage at Rogue level 3/);
  assert.equal((await find("ren2", "ki")).uses, "3 points at level 3, back on a Short Rest");
  assert.equal((await find("tedona", "rage-2014")).uses, "3 uses per Long Rest at level 3");
});
