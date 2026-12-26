import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDeck } from "../src/load.ts";

test("the starter wizard is a valid filled deck of the six test cards", async () => {
  const wizard = await loadDeck("decks/starter-wizard.json");
  const blank = await loadDeck("decks/test-cards.json");
  assert.deepEqual(wizard.errors, []);
  assert.equal(wizard.deck?.name, "Starter wizard");
  assert.equal(wizard.deck?.fill, true);
  assert.deepEqual(wizard.deck?.character, {
    modifiers: { STR: -1, DEX: 2, CON: 1, INT: 3, WIS: 1, CHA: 0 },
    proficiency: 2,
    spellAbility: "INT",
    proficientWeapons: ["shortbow"],
  });
  assert.deepEqual(wizard.cards.map(({ card, qty }) => [card.id, qty]), blank.cards.map(({ card, qty }) => [card.id, qty]));
  assert.ok(wizard.warnings.every(({ field }) => field === "art"), "only warnings about art");
});
