import assert from "node:assert/strict";
import { test } from "node:test";
import { describeBack } from "../src/back.ts";
import type { Weapon } from "../src/schema.ts";
import { TEST_CARDS, classFeature, feat, magicItem, spell, weapon } from "./helpers/print-cards.ts";

const HIGHER = "At higher levels";
const MASTERY = "Only if you have Weapon Mastery";
const SPOKEN = { text: "Components: verbal, somatic" };

test("the six test cards", () => {
  const backs = TEST_CARDS.map(({ card }) => describeBack(card));
  assert.deepEqual(backs, [
    { name: "Longsword", bar: "weapon", id: "longsword", parts: [
      { text: "Versatile: use both hands to roll the larger damage die." },
      { heading: MASTERY, text: "Sap: On a hit, the target has Disadvantage on its next attack roll before your next turn starts." },
    ] },
    { name: "Shortbow", bar: "weapon", id: "shortbow", parts: [
      { text: "Ammunition: you need arrows, and each attack uses one. Two-Handed: you need both hands to attack. Range: beyond 80 ft you have Disadvantage on the attack roll, and you can't attack beyond 320 ft." },
      { heading: MASTERY, text: "Vex: On a hit that deals damage, you have Advantage on your next attack roll against that target before the end of your next turn." },
    ] },
    { name: "Fire Bolt", bar: "evocation", id: "fire-bolt", parts: [
      { text: "Make a ranged spell attack against a creature or object in range. On a hit, it takes 1d10 fire damage. A flammable object you hit starts burning if nobody is wearing or carrying it." },
      { heading: HIGHER, text: "2d10 at level 5, 3d10 at level 11, 4d10 at level 17" }, SPOKEN,
    ] },
    { name: "Burning Hands", bar: "evocation", id: "burning-hands", parts: [
      { text: "Each creature in a 15-foot cone makes a DEX save. It takes 3d6 fire damage on a failure, or half as much on a success. Flammable objects in the cone start burning if nobody is wearing or carrying them." },
      { heading: HIGHER, text: "+1d6 for each slot level above 1" }, SPOKEN,
    ] },
    { name: "Cure Wounds", bar: "abjuration", id: "cure-wounds", parts: [
      { text: "A creature you touch regains Hit Points equal to 2d8 plus your spellcasting modifier." },
      { heading: HIGHER, text: "+2d8 for each slot level above 1" }, SPOKEN,
    ] },
    { name: "Magic Missile", bar: "evocation", id: "magic-missile", parts: [
      { text: "Create three glowing darts. Each one hits a creature of your choice that you can see in range and deals 1d4 + 1 force damage. The darts all strike at the same time, and you can send them at one creature or several." },
      { heading: HIGHER, text: "+1 dart for each slot level above 1" }, SPOKEN,
    ] },
  ]);
});

test("components are written as words", () => {
  const words = (v: boolean, s: boolean, m: string | null) => describeBack(spell({ components: { v, s, m } })).parts.at(-1);
  assert.deepEqual(words(true, false, "a bit of sponge"), { text: "Components: verbal, material (a bit of sponge)" });
  assert.deepEqual(words(true, true, "a bit of sponge"), { text: "Components: verbal, somatic, material (a bit of sponge)" });
  assert.deepEqual(words(false, true, null), { text: "Components: somatic" });
  assert.deepEqual(words(false, false, null), { text: "Components: none" });
});

test("parts that don't apply are left out, with their headings", () => {
  assert.deepEqual(describeBack(weapon({ rules: "One.\nTwo.", mastery: undefined })).parts, [{ text: "One.\nTwo." }]);
  assert.deepEqual(describeBack(spell({ rules: "One.", scaling: undefined })).parts, [{ text: "One." }, SPOKEN]);
});

test("a magic item's attunement, charges and base weapon's mastery", () => {
  const parts = (changes: Parameters<typeof magicItem>[0]) => describeBack(magicItem(changes)).parts;
  const rules = { text: "It does something." };
  assert.deepEqual(describeBack(magicItem()), { name: "Ring", bar: "magic-item", id: "ring", parts: [rules] });
  assert.deepEqual(parts({ attunement: true, singleUse: true }), [rules, { heading: "Needs attunement", text: "Any character can attune to it." }]);
  assert.deepEqual(parts({ attunement: "a bard", charges: { max: 7, regain: "At dawn." } }),
    [rules, { heading: "Needs attunement", text: "By a bard." }, { heading: "7 charges", text: "At dawn." }]);
  assert.deepEqual(parts({ charges: { max: 1, regain: null } }), [rules, { heading: "1 charge", text: "They don't come back." }]);
  const sword = { category: "weapon", baseWeapon: "longsword", charges: { max: 3, regain: "At dusk." } } as const;
  const base = weapon() as Weapon;
  assert.deepEqual(parts({ ...sword, base }), [rules, { heading: "3 charges", text: "At dusk." }, describeBack(base).parts[1]]);
  assert.deepEqual(parts({ ...sword, base: { ...base, mastery: undefined } }).length, 2);
  assert.throws(() => parts(sword), /longsword/);
});

test("a feat's prerequisite comes after its rules, if it has one", () => {
  const rules = { text: "Luck helps you." };
  assert.deepEqual(describeBack(feat()), { name: "Lucky", bar: "feat", id: "lucky", parts: [rules] });
  assert.deepEqual(describeBack(feat({ prerequisite: "Level 4+" })).parts, [rules, { heading: "Prerequisite", text: "Level 4+" }]);
});

test("a class feature's By level part comes after its rules, if it has one", () => {
  const rules = { text: "Dash, Disengage or Hide." };
  assert.deepEqual(describeBack(classFeature()), { name: "Cunning", bar: "class-feature", id: "cunning", parts: [rules] });
  assert.deepEqual(describeBack(classFeature({ scaling: "More at 5." })).parts, [rules, { heading: "By level", text: "More at 5." }]);
});
