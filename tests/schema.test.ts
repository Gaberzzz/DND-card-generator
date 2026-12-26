import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { checkCard, checkDeck } from "../src/schema.ts";
import type { Checked } from "../src/schema.ts";

type Data = Record<string, unknown>;

// The JSON examples in the product spec: a weapon, a spell and a deck.
const spec = await readFile("docs/product-spec.md", "utf8");
const [weapon, spell, deck] = [...spec.matchAll(/```json\n(.*?)```/gs)].map((match) => JSON.parse(match[1]) as Data);

function accepts<T>(result: Checked<T>): T {
  assert.deepEqual(result.problems, []);
  assert.ok(result.value);
  return result.value;
}

const card = (changes: Data) => checkCard({ ...spell, ...changes });
const roll = (value: unknown) => card({ rolls: [value] });

test("the product spec's examples are accepted unchanged", () => {
  assert.deepEqual(accepts(checkCard(weapon)), weapon);
  assert.deepEqual(accepts(checkCard(spell)), spell);
  assert.deepEqual(accepts(checkDeck(deck)), deck);
});

test("optional parts can be left out", () => {
  accepts(card({ rolls: [] }));
  const { actionType, area, scaling, ...slowSpell } = spell;
  accepts(checkCard({ ...slowSpell, castingTime: "10 minutes" }));
  const { altDamage, mastery, ...plainWeapon } = weapon;
  accepts(checkCard({ ...plainWeapon, properties: [], range: { normal: 80, long: 320 } }));
  accepts(card({ components: { v: true, s: false, m: "a feather" } }));
  accepts(card({ tip: "Aim low.", art: "assets/art/fire.png" }));
});

test("blank art counts as no art", () => {
  assert.equal(accepts(card({ art: "  " })).art, undefined);
});

test("every roll kind is accepted, with and without its optional fields", () => {
  const repeated = { count: 3, countLabel: "darts" };
  for (const value of [
    { kind: "attack", formula: ["FINESSE", "PROF"] },
    { kind: "damage", dice: "1d8", damageType: "cold" },
    { kind: "damage", dice: "1d8", damageType: "cold", formula: ["STR", 1], ...repeated },
    { kind: "save", ability: "WIS", onSuccess: "none", formula: [8, "PROF", "SPELL"] },
    { kind: "heal", dice: "2d8", formula: ["SPELL"] },
    { kind: "heal", dice: "2d8", formula: ["SPELL"], ...repeated },
    { kind: "auto", dice: "1d4", damageType: "force" },
    { kind: "auto", dice: "1d4 + 1", damageType: "force", ...repeated },
    { kind: "auto", dice: "10d20+12", damageType: "force" },
  ]) accepts(roll(value));
});

test("a deck gets its defaults", () => {
  const { fill, back, cards } = accepts(checkDeck({ name: "Tiny", edition: "2024", cards: [{ id: "a" }] }));
  assert.deepEqual({ fill, back, cards }, { fill: false, back: "rules", cards: [{ id: "a", qty: 1 }] });
});

test("a deck can name a picture for its backs", () => {
  const deck = { name: "Tiny", edition: "2024", back: "art", cards: [{ id: "a" }] };
  assert.equal(accepts(checkDeck({ ...deck, backArt: " assets/art/back.png " })).backArt, "assets/art/back.png");
  assert.equal(accepts(checkDeck({ ...deck, backArt: "  " })).backArt, undefined, "blank counts as left out");
  assert.equal(accepts(checkDeck(deck)).backArt, undefined);
});

// Mistakes. Each case makes one, and must give exactly one problem.

function rejects(result: Checked<unknown>, field: string, ...parts: string[]) {
  assert.equal(result.value, undefined);
  assert.equal(result.problems.length, 1, JSON.stringify(result.problems));
  const [problem] = result.problems;
  assert.equal(problem.field, field);
  for (const part of parts) assert.ok(problem.message.includes(part), `"${problem.message}" should include "${part}"`);
}

const without = (data: Data, field: string) => Object.fromEntries(Object.entries(data).filter(([name]) => name !== field));
const deckWith = (changes: Data) => checkDeck({ ...deck, ...changes });
const weaponWith = (changes: Data) => checkCard({ ...weapon, ...changes });

test("a missing required field is named", () => {
  const everyCard = ["id", "type", "edition", "name", "typeLine", "summary", "rules", "rolls"];
  for (const field of [...everyCard, "actionType", "range", "properties"]) {
    rejects(checkCard(without(weapon, field)), field, "missing");
  }
  const spellFields = ["level", "school", "castingTime", "range", "duration", "concentration", "ritual", "components"];
  for (const field of [...everyCard, ...spellFields]) rejects(checkCard(without(spell, field)), field, "missing");
  for (const field of ["name", "edition", "cards"]) rejects(checkDeck(without(deck, field)), field, "missing");
  rejects(deckWith({ cards: [{ qty: 1 }] }), "cards[0].id", "missing");
  rejects(weaponWith({ range: { normal: 5 } }), "range.long", "missing");
  rejects(weaponWith({ range: { long: null } }), "range.normal", "missing");
  rejects(weaponWith({ altDamage: { dice: "1d10" } }), "altDamage.label", "missing");
  rejects(weaponWith({ altDamage: { label: "Two hands" } }), "altDamage.dice", "missing");
  rejects(weaponWith({ mastery: { name: "Sap" } }), "mastery.text", "missing");
  rejects(weaponWith({ mastery: { text: "Sap" } }), "mastery.name", "missing");
  for (const field of ["v", "s", "m"]) {
    rejects(card({ components: without({ v: true, s: true, m: null }, field) }), `components.${field}`, "missing");
  }
});

test("a missing roll field is named", () => {
  const rolls = {
    attack: { formula: ["STR"] },
    damage: { dice: "1d8", damageType: "fire" },
    save: { ability: "DEX", onSuccess: "half", formula: [8] },
    heal: { dice: "1d8", formula: ["SPELL"] },
    auto: { dice: "1d4", damageType: "force" },
  };
  for (const [kind, fields] of Object.entries(rolls)) {
    for (const field of Object.keys(fields)) {
      rejects(roll({ kind, ...without(fields, field) }), `rolls[0].${field}`, "missing");
    }
  }
  rejects(roll({ formula: ["STR"] }), "rolls[0].kind", "missing", "attack", "auto");
});

test("an unknown field is named at every level", () => {
  const unknown = "isn't part of the format";
  rejects(card({ tips: "Aim low." }), "tips", unknown);
  rejects(card({ mastery: { name: "Sap", text: "..." } }), "mastery", unknown);
  rejects(weaponWith({ level: 1 }), "level", unknown);
  rejects(weaponWith({ range: { normal: 5, long: null, max: 9 } }), "range.max", unknown);
  rejects(weaponWith({ altDamage: { label: "Two hands", dice: "1d10", bonus: 1 } }), "altDamage.bonus", unknown);
  rejects(weaponWith({ mastery: { name: "Sap", text: "...", dc: 1 } }), "mastery.dc", unknown);
  rejects(card({ components: { v: true, s: true, m: null, x: 1 } }), "components.x", unknown);
  rejects(roll({ kind: "auto", dice: "1d4", damageType: "force", formula: ["STR"] }), "rolls[0].formula", unknown);
  rejects(roll({ kind: "attack", formula: ["STR"], count: 2 }), "rolls[0].count", unknown);
  rejects(deckWith({ colour: "red" }), "colour", unknown);
  rejects(deckWith({ cards: [{ id: "a", count: 2 }] }), "cards[0].count", unknown);
  rejects(deckWith({ character: { level: 3 } }), "character.level", unknown);
  rejects(deckWith({ character: { modifiers: { LUCK: 3 } } }), "character.modifiers.LUCK", unknown);
  assert.deepEqual(card({ a: 1, b: 2 }).problems.map(({ field }) => field), ["a", "b"]);
});

test("text can't be blank or another type", () => {
  const cases: [string, (value: unknown) => Checked<unknown>][] = [
    ...["name", "typeLine", "summary", "rules", "tip", "castingTime", "range", "area", "duration", "scaling"].map(
      (field) => [field, (value: unknown) => card({ [field]: value })] as [string, (value: unknown) => Checked<unknown>],
    ),
    ["name", (value) => deckWith({ name: value })],
    ["altDamage.label", (value) => weaponWith({ altDamage: { label: value, dice: "1d10" } })],
    ["mastery.name", (value) => weaponWith({ mastery: { name: value, text: "..." } })],
    ["mastery.text", (value) => weaponWith({ mastery: { name: "Sap", text: value } })],
    ["components.m", (value) => card({ components: { v: true, s: true, m: value } })],
    ["rolls[0].countLabel", (value) => roll({ kind: "auto", dice: "1d4", damageType: "force", count: 3, countLabel: value })],
  ];
  for (const [field, change] of cases) {
    for (const value of ["", "  ", 5]) rejects(change(value), field, "text", "blank");
    if (field !== "components.m") rejects(change(null), field, "null");
  }
  rejects(card({ art: 5 }), "art", "5", "image path");
});

test("fixed lists give the accepted values", () => {
  rejects(card({ type: "monster" }), "type", '"monster"', "weapon or spell");
  rejects(card({ edition: 2024 }), "edition", "2024", '"2014" or "2024"');
  rejects(deckWith({ edition: "5e" }), "edition", '"5e"', '"2014" or "2024"');
  rejects(card({ school: "fire" }), "school", '"fire"', "abjuration", "transmutation");
  rejects(card({ actionType: "Action" }), "actionType", '"Action"', "action, bonus, reaction");
  rejects(weaponWith({ properties: ["sharp"] }), "properties[0]", '"sharp"', "ammunition", "versatile");
  rejects(deckWith({ backArt: 5 }), "backArt", "5", "image path");
  rejects(deckWith({ back: "blank" }), "back", '"blank"', "rules or art");
  rejects(deckWith({ character: { spellAbility: "LUCK" } }), "character.spellAbility", '"LUCK"', "STR", "CHA");
  rejects(roll({ kind: "zap" }), "rolls[0].kind", '"zap"', "attack, damage, save, heal, auto");
  rejects(roll({ kind: "auto", dice: "1d4", damageType: "ice" }), "rolls[0].damageType", '"ice"', "acid", "thunder");
  const save = { kind: "save", ability: "DEX", onSuccess: "half", formula: [8] };
  rejects(roll({ ...save, ability: "SPELL" }), "rolls[0].ability", '"SPELL"', "STR", "CHA");
  rejects(roll({ ...save, onSuccess: "quarter" }), "rolls[0].onSuccess", '"quarter"', "half or none");
});

test("true or false fields don't take text", () => {
  rejects(card({ ritual: "yes" }), "ritual", '"yes"', "true or false");
  rejects(card({ concentration: null }), "concentration", "null", "true or false");
  rejects(card({ components: { v: 1, s: true, m: null } }), "components.v", "1", "true or false");
  rejects(card({ components: { v: true, s: 1, m: null } }), "components.s", "1", "true or false");
  rejects(deckWith({ fill: "true" }), "fill", '"true"', "true or false");
});

test("numbers must be whole and in range", () => {
  const cases: [string, (value: unknown) => Checked<unknown>, unknown[], string][] = [
    ["level", (level) => card({ level }), [-1, 10], "from 0 to 9"],
    ["cards[0].qty", (qty) => deckWith({ cards: [{ id: "a", qty }] }), [0, -1], "1 or more"],
    ["character.modifiers.STR", (STR) => deckWith({ character: { modifiers: { STR } } }), [-6, 11, 16], "from -5 to 10"],
    ["character.proficiency", (proficiency) => deckWith({ character: { proficiency } }), [1, 7], "from 2 to 6"],
    ["range.normal", (normal) => weaponWith({ range: { normal, long: null } }), [0], "1 or more"],
    ["range.long", (long) => weaponWith({ range: { normal: 5, long } }), [0], "or null"],
    ["rolls[0].count", (count) => roll({ kind: "auto", dice: "1d4", damageType: "force", count, countLabel: "darts" }), [1], "2 or more"],
  ];
  for (const [field, change, outside, accepted] of cases) {
    for (const value of [...outside, 1.5, "3"]) rejects(change(value), field, JSON.stringify(value), "whole number", accepted);
  }
  for (const value of [-5, 10]) accepts(deckWith({ character: { modifiers: { STR: value } } }));
  for (const value of [2, 6]) accepts(deckWith({ character: { proficiency: value } }));
  for (const value of [0, 9]) accepts(card({ level: value }));
});

test("long range must be larger than normal", () => {
  for (const long of [5, 4]) rejects(weaponWith({ range: { normal: 5, long } }), "range.long", "larger than normal");
  const { problems } = weaponWith({ range: { normal: 5, long: 4, max: 9 } });
  assert.deepEqual(problems.map(({ field }) => field).sort(), ["range.long", "range.max"], "one mistake doesn't hide the other");
});

test("dice must be real dice", () => {
  for (const dice of ["d8", "1d7", "0d6", "1d4 + 0", "1d4 - 1", "1d", "1D8", "2d6 fire", "", 6]) {
    rejects(roll({ kind: "auto", dice, damageType: "force" }), "rolls[0].dice", JSON.stringify(dice), "1d8");
  }
  rejects(weaponWith({ altDamage: { label: "Two hands", dice: "d10" } }), "altDamage.dice", "1d8");
});

test("formulas use known terms", () => {
  for (const term of ["STRENGTH", "str", 1.5, null]) {
    rejects(roll({ kind: "attack", formula: ["STR", term] }), "rolls[0].formula[1]", JSON.stringify(term), "whole number", "FINESSE");
  }
  rejects(roll({ kind: "attack", formula: [] }), "rolls[0].formula", "at least one");
  rejects(roll({ kind: "attack", formula: "STR" }), "rolls[0].formula", '"STR"', "list");
});

test("count and countLabel go together", () => {
  for (const base of [{ kind: "auto", dice: "1d4", damageType: "force" }, { kind: "damage", dice: "1d4", damageType: "force" },
    { kind: "heal", dice: "1d4", formula: ["SPELL"] }]) {
    rejects(roll({ ...base, count: 3 }), "rolls[0].countLabel", "missing", "count");
    rejects(roll({ ...base, countLabel: "darts" }), "rolls[0].count", "missing", "countLabel");
  }
});

test("IDs have one form", () => {
  for (const id of ["Longsword", "fire bolt", "-a", "a-", "a--b", "", "../a", 3]) {
    rejects(card({ id }), "id", JSON.stringify(id), "ID");
    rejects(deckWith({ cards: [{ id }] }), "cards[0].id", JSON.stringify(id), "ID");
    rejects(deckWith({ character: { proficientWeapons: [id] } }), "character.proficientWeapons[0]", JSON.stringify(id), "ID");
  }
});

test("a deck needs at least one card", () => {
  rejects(deckWith({ cards: [] }), "cards", "at least one card");
});

test("groups and lists can't be something else", () => {
  for (const value of [null, [], "a", 3]) {
    rejects(checkCard(value), "", "fields in { }");
    rejects(checkDeck(value), "", "fields in { }");
    rejects(roll(value), "rolls[0]", "fields in { }");
    rejects(weaponWith({ range: value }), "range", "fields in { }");
    rejects(card({ components: value }), "components", "fields in { }");
    rejects(deckWith({ character: value }), "character", "fields in { }");
    rejects(deckWith({ cards: [value] }), "cards[0]", "fields in { }");
  }
  for (const value of [null, {}, "a"]) {
    rejects(card({ rolls: value }), "rolls", "list");
    rejects(weaponWith({ properties: value }), "properties", "list");
    rejects(deckWith({ cards: value }), "cards", "list");
    rejects(deckWith({ character: { proficientWeapons: value } }), "character.proficientWeapons", "list");
  }
});

test("a third roll is an error, and doesn't hide mistakes inside the rolls", () => {
  const good = { kind: "attack", formula: ["STR"] };
  rejects(card({ rolls: [good, good, good] }), "rolls", "at most 2");
  const { problems } = card({ rolls: [{ kind: "attack", formula: ["STRENGTH"] }, null, { kind: "auto", dice: "d4", damageType: "force", count: 3 }] });
  assert.deepEqual(problems.map(({ field }) => field).sort(), [
    "rolls", "rolls[0].formula[0]", "rolls[1]", "rolls[2].countLabel", "rolls[2].dice",
  ]);
});
