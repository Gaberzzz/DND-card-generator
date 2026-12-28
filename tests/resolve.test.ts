import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveFormula } from "../src/resolve.ts";
import type { Character, Term } from "../src/schema.ts";
import { classFeature, feat, magicItem, spell, weapon } from "./helpers/print-cards.ts";

const WIZARD: Character = {
  modifiers: { STR: -1, DEX: 2, CON: 1, INT: 3, WIS: 1, CHA: 0 },
  proficiency: 2,
  spellAbility: "INT",
  proficientWeapons: ["shortbow"],
};
const longsword = weapon();
const shortbow = weapon({ id: "shortbow" });
const total = (formula: Term[], card = spell(), character = WIZARD) => resolveFormula(card, formula, character);

test("each ability adds its modifier", () => {
  for (const [ability, value] of Object.entries(WIZARD.modifiers!)) {
    assert.deepEqual(total([ability as Term]), { value, proficient: true });
  }
});

test("FINESSE adds the higher of STR and DEX", () => {
  const withMods = (STR: number, DEX: number) => ({ ...WIZARD, modifiers: { STR, DEX } });
  assert.equal(total(["FINESSE"]).value, 2);
  assert.equal(total(["FINESSE"], spell(), withMods(4, 1)).value, 4);
  assert.equal(total(["FINESSE"], spell(), withMods(3, 3)).value, 3);
  assert.equal(total(["FINESSE"], spell(), withMods(-3, -2)).value, -2);
});

test("SPELL adds the modifier of the spellcasting ability", () => {
  assert.equal(total(["SPELL"]).value, 3);
  assert.equal(total(["SPELL"], spell(), { ...WIZARD, spellAbility: "WIS" }).value, 1);
});

test("PROF counts on spells and on proficient weapons only", () => {
  assert.deepEqual(total(["SPELL", "PROF"]), { value: 5, proficient: true });
  assert.deepEqual(total(["DEX", "PROF"], shortbow), { value: 4, proficient: true });
  assert.deepEqual(total(["STR", "PROF"], longsword), { value: -1, proficient: false });
  assert.deepEqual(total(["PROF"], shortbow, { ...WIZARD, proficientWeapons: [] }), { value: 0, proficient: false });
  assert.deepEqual(total(["STR"], longsword), { value: -1, proficient: true });
});

test("whole numbers are added, and totals can be zero or negative", () => {
  assert.equal(total([8, "PROF", "SPELL"]).value, 13);
  assert.equal(total(["STR", 1]).value, 0);
  assert.equal(total(["STR", -2]).value, -3);
  assert.equal(total([-5]).value, -5);
});

test("a missing value is a programming error", () => {
  assert.throws(() => total(["CHA"], spell(), { ...WIZARD, modifiers: { STR: 1 } }), /modifiers\.CHA/);
  assert.throws(() => total(["PROF"], spell(), { ...WIZARD, proficiency: undefined }), /proficiency/);
  assert.throws(() => total(["SPELL"], spell(), { ...WIZARD, spellAbility: undefined }), /spellAbility/);
  assert.throws(() => total(["PROF"], longsword, { ...WIZARD, proficientWeapons: undefined }), /proficientWeapons/);
});

test("PROF on a magic item depends on its base weapon, if it has one", () => {
  const sword = magicItem({ category: "weapon", baseWeapon: "longsword" });
  const strong = { ...WIZARD, modifiers: { STR: 3 } };
  assert.deepEqual(total(["STR", "PROF", 1], sword, { ...strong, proficientWeapons: ["longsword"] }), { value: 6, proficient: true });
  assert.deepEqual(total(["STR", "PROF", 1], sword, strong), { value: 4, proficient: false });
  assert.deepEqual(total([8, "PROF", "SPELL"], magicItem(), { ...WIZARD, proficientWeapons: undefined }), { value: 13, proficient: true });
});

test("PROF always counts on a feat", () => {
  assert.deepEqual(total(["DEX", "PROF"], feat(), { modifiers: { DEX: 2 }, proficiency: 2 }), { value: 4, proficient: true });
});

test("LEVEL adds the character's level in the card's own class", () => {
  const character: Character = { ...WIZARD, classLevels: { fighter: 3, rogue: 2 } };
  assert.deepEqual(total(["LEVEL"], classFeature({ class: "fighter" }), character), { value: 3, proficient: true });
  const rogue = classFeature({ class: "rogue" });
  assert.deepEqual(total(["DEX", "PROF", "LEVEL"], rogue, { ...character, proficientWeapons: undefined }), { value: 6, proficient: true });
  assert.throws(() => total(["LEVEL"], classFeature({ class: "bard" }), character), /classLevels\.bard/);
});
