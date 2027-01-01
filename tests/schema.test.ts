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
  rejects(card({ type: "monster" }), "type", '"monster"', "one of weapon, spell, magic-item, feat, class-feature");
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

// Magic items

const wand = {
  id: "wand", type: "magic-item", edition: "2024", name: "Wand", category: "wand", rarity: "rare", attunement: "a wizard",
  actionType: "action", summary: "Zap.", rules: "It zaps.", rolls: [],
};
const item = (changes: Data) => checkCard({ ...wand, ...changes });
const sword = (changes: Data) => item({ category: "weapon", baseWeapon: "longsword", ...changes });
const itemWithout = (field: string, from: Data = wand) => checkCard(Object.fromEntries(Object.entries(from).filter(([key]) => key !== field)));
/** Checks that one field is refused with exactly this message. */
const says = (result: Checked<unknown>, field: string, message: string) => assert.deepEqual(result.problems, [{ field, message }]);

test("magic items accept every category, rarity and optional field", () => {
  assert.deepEqual(accepts(item({})), wand);
  for (const category of ["armor", "potion", "ring", "rod", "scroll", "staff", "wand", "wondrous item"]) accepts(item({ category }));
  for (const rarity of ["common", "uncommon", "rare", "very rare", "legendary", "artifact"]) accepts(item({ rarity }));
  for (const attunement of [true, false, "a druid"]) accepts(item({ attunement }));
  for (const actionType of ["action", "bonus"]) accepts(item({ actionType }));
  accepts(item({ actionType: null, activationTime: "1 minute", range: "60 ft", duration: "1 hour" }));
  accepts(item({ charges: { max: 1, regain: null }, singleUse: false }));
  accepts(item({ singleUse: true, ammunition: false }));
  accepts(sword({}));
  accepts(item({ category: "weapon", ammunition: true, range: "As the bow" }));
});

test("magic items need their own fields, and say what each accepts", () => {
  const rarities = "one of common, uncommon, rare, very rare, legendary, artifact";
  const attune = 'true, false or who can attune, such as "a spellcaster"';
  says(itemWithout("rarity"), "rarity", `missing. Use ${rarities}.`);
  says(item({ rarity: "epic" }), "rarity", `"epic" isn't accepted. Use ${rarities}.`);
  rejects(itemWithout("category"), "category", "missing", "armor", "wondrous item");
  rejects(item({ category: "gem" }), "category", '"gem"', "wondrous item");
  says(itemWithout("attunement"), "attunement", `missing. Use ${attune}.`);
  for (const attunement of ["", null, 3]) says(item({ attunement }), "attunement", `${JSON.stringify(attunement)} isn't accepted. Use ${attune}.`);
  rejects(item({ attunement: "  " }), "attunement", attune);
  says(itemWithout("actionType"), "actionType", "missing. Use action, bonus, reaction, or null if it takes none of these.");
  rejects(item({ actionType: "magic" }), "actionType", '"magic"', "or null");
  rejects(item({ charges: { max: 0, regain: null } }), "charges.max", "0", "1 or more");
  rejects(item({ charges: { max: 3 } }), "charges.regain", "missing", "or null");
  for (const field of ["typeLine", "base", "properties"]) says(item({ [field]: "x" }), field, "isn't part of the format.");
});

test("magic item fields that don't go together", () => {
  says(item({ activationTime: "1 minute" }), "activationTime", "can only be used when actionType is null.");
  says(item({ singleUse: true, charges: { max: 3, regain: null } }), "singleUse", "can't be true with charges. Keep one.");
  says(item({ category: "weapon" }), "baseWeapon", "missing. Use a weapon card's ID, or set ammunition to true for magic ammunition.");
  says(item({ baseWeapon: "longsword" }), "baseWeapon", "only an item of category weapon can have one.");
  says(item({ ammunition: true }), "ammunition", "can only be true for an item of category weapon.");
  says(sword({ ammunition: true }), "ammunition", "can't be true with baseWeapon. Keep one.");
  says(sword({ range: "5 ft" }), "range", "comes from the base weapon. Remove it.");
  const { problems } = sword({ rarity: "epic", range: "5 ft", singleUse: true, charges: { max: 0, regain: null } });
  assert.deepEqual(problems.map(({ field }) => field).sort(), ["charges.max", "range", "rarity", "singleUse"], "no mistake hides another");
});

test("a fixed bonus is written once, on magic items only", () => {
  const heal = (dice: string, formula: unknown[]) => [{ kind: "heal", dice, formula }];
  accepts(item({ rolls: heal("2d4", [2]) }));
  accepts(item({ rolls: heal("2d4 + 2", ["SPELL"]) }));
  accepts(item({ rolls: [{ kind: "damage", dice: "1d4 + 1", damageType: "fire" }] }));
  accepts(card({ rolls: heal("2d4 + 2", [2]) }));
  says(item({ rolls: heal("2d4 + 2", [2]) }), "rolls[0].dice",
    "already has a bonus, so it can't have a formula of only whole numbers too. Put the whole bonus in formula.");
});

// Feats

const lucky = {
  id: "lucky", type: "feat", edition: "2024", name: "Lucky", category: "origin", prerequisite: null,
  actionType: null, abilityKind: "passive", summary: "You are lucky.", rules: "Luck helps you.", rolls: [],
};
const feat = (changes: Data) => checkCard({ ...lucky, ...changes });
const { abilityKind: _kind, ...noKind } = lucky;
/** A feat that gives no kind, because its action or time decides it. */
const active = (changes: Data) => checkCard({ ...noKind, ...changes });
const FIVE_KINDS = "attack, damage, save, heal, auto";

test("feats accept every category and optional field", () => {
  assert.deepEqual(accepts(feat({})), lucky);
  for (const category of ["origin", "general", "fighting style", "epic boon"]) accepts(feat({ category }));
  for (const actionType of ["action", "bonus"]) accepts(active({ actionType }));
  accepts(active({ prerequisite: "Level 4+", activationTime: "1 hour", range: "60 ft", uses: "Once per turn" }));
});

test("feats need their own fields, and say what each accepts", () => {
  const categories = "one of origin, general, fighting style, epic boon";
  const needs = "text that isn't blank, or null if it has none";
  says(itemWithout("category", lucky), "category", `missing. Use ${categories}.`);
  says(feat({ category: "racial" }), "category", `"racial" isn't accepted. Use ${categories}.`);
  says(itemWithout("prerequisite", lucky), "prerequisite", `missing. Use ${needs}.`);
  for (const prerequisite of ["", "  ", 4]) rejects(feat({ prerequisite }), "prerequisite", needs);
  says(itemWithout("actionType", lucky), "actionType", "missing. Use action, bonus, reaction, or null if it takes none of these.");
  says(active({ actionType: "bonus", activationTime: "1 hour" }), "activationTime", "can only be used when actionType is null.");
  for (const field of ["typeLine", "attunement", "duration"]) says(feat({ [field]: "x" }), field, "isn't part of the format.");
  const { problems } = active({ category: "racial", actionType: "bonus", activationTime: "1 hour" });
  assert.deepEqual(problems.map(({ field }) => field).sort(), ["activationTime", "category"], "no mistake hides another");
});

test("feats accept named rolls and every other kind", () => {
  const named = { kind: "named", heading: "Initiative", dice: "1d20" };
  const rolls = (...values: unknown[]) => feat({ rolls: values });
  accepts(rolls(named, { ...named, formula: ["DEX", "PROF"] }));
  for (const value of [
    { kind: "attack", formula: ["STR"] },
    { kind: "damage", dice: "1d6", damageType: "fire" },
    { kind: "save", ability: "DEX", onSuccess: "none", formula: [8, "PROF", "CON"] },
    { kind: "heal", dice: "1d4", formula: ["PROF"] },
    { kind: "auto", dice: "1d4", damageType: "force" },
  ]) accepts(rolls(value));
  says(rolls({ kind: "named", dice: "2d4" }), "rolls[0].heading", "missing. Use text that isn't blank.");
  rejects(rolls({ ...named, heading: " " }), "rolls[0].heading", "text that isn't blank");
  rejects(rolls({ kind: "named", heading: "Luck" }), "rolls[0].dice", "missing");
  says(rolls({ ...named, count: 2 }), "rolls[0].count", "isn't part of the format.");
  says(rolls({ kind: "luck" }), "rolls[0].kind", `"luck" isn't accepted. Use one of ${FIVE_KINDS}, named.`);
  says(rolls(named, named, named), "rolls", "a card can have at most 2 rolls.");
  says(rolls({ ...named, dice: "2d4 + 2", formula: [2] }), "rolls[0].dice",
    "already has a bonus, so it can't have a formula of only whole numbers too. Put the whole bonus in formula.");
});

test("only feats and class features have named rolls", () => {
  const changes = { rolls: [{ kind: "named", heading: "Initiative", dice: "1d20" }] };
  for (const result of [checkCard({ ...weapon, ...changes }), card(changes), item(changes)]) {
    says(result, "rolls[0].kind", `"named" isn't accepted. Use one of ${FIVE_KINDS}.`);
  }
});

// Class features

const cunning = {
  id: "cunning-action", type: "class-feature", edition: "2024", name: "Cunning Action", class: "rogue", subclass: null,
  level: 2, actionType: "bonus", summary: "Dash, Disengage or Hide.", rules: "On your turn, you can take a Bonus Action.", rolls: [],
};
const feature = (changes: Data) => checkCard({ ...cunning, ...changes });
const CLASS_LIST = "one of barbarian, bard, cleric, druid, fighter, monk, paladin, ranger, rogue, sorcerer, warlock, wizard";

test("class features accept every class, level and optional field", () => {
  assert.deepEqual(accepts(feature({})), cunning);
  for (const value of CLASS_LIST.slice("one of ".length).split(", ")) accepts(feature({ class: value }));
  for (const level of [1, 20]) accepts(feature({ level }));
  for (const actionType of ["action", "bonus"]) accepts(feature({ actionType }));
  accepts(feature({ subclass: "Thief", actionType: null, activationTime: "1 minute", range: "60 ft", uses: "Once per turn", scaling: "More at 5." }));
  accepts(feature({ rolls: [{ kind: "named", heading: "Extra damage", dice: "1d6" }] }));
});

test("class features need their own fields, and say what each accepts", () => {
  const subclass = "text that isn't blank, or null if it belongs to the class itself";
  says(itemWithout("class", cunning), "class", `missing. Use ${CLASS_LIST}.`);
  says(feature({ class: "artificer" }), "class", `"artificer" isn't accepted. Use ${CLASS_LIST}.`);
  says(itemWithout("subclass", cunning), "subclass", `missing. Use ${subclass}.`);
  for (const value of ["", "  ", 3]) rejects(feature({ subclass: value }), "subclass", subclass);
  says(itemWithout("level", cunning), "level", "missing. Use a whole number from 1 to 20.");
  for (const level of [0, 21, 1.5]) says(feature({ level }), "level", `${level} isn't accepted. Use a whole number from 1 to 20.`);
  says(itemWithout("actionType", cunning), "actionType", "missing. Use action, bonus, reaction, or null if it takes none of these.");
  says(feature({ activationTime: "1 hour" }), "activationTime", "can only be used when actionType is null.");
  for (const field of ["typeLine", "category", "prerequisite"]) says(feature({ [field]: "x" }), field, "isn't part of the format.");
  says(feature({ rolls: [{ kind: "named", heading: "Luck", dice: "2d4 + 2", formula: [2] }] }), "rolls[0].dice",
    "already has a bonus, so it can't have a formula of only whole numbers too. Put the whole bonus in formula.");
  const { problems } = feature({ class: "artificer", level: 21 });
  assert.deepEqual(problems.map(({ field }) => field).sort(), ["class", "level"], "no mistake hides another");
});

test("only class features can use LEVEL, and it is listed only there", () => {
  const withLevel = { rolls: [{ kind: "heal", dice: "1d10", formula: ["PROF", "LEVEL"] }] };
  accepts(feature(withLevel));
  accepts(feature({ rolls: [{ kind: "named", heading: "Focus", dice: "1d6", formula: ["LEVEL"] }] }));
  for (const result of [checkCard({ ...weapon, rolls: [{ kind: "attack", formula: ["STR", "LEVEL"] }] }), card(withLevel), item(withLevel), feat(withLevel)]) {
    const [problem] = result.problems;
    assert.equal(result.problems.length, 1, JSON.stringify(result.problems));
    assert.match(problem.field, /^rolls\[0\]\.formula\[1\]$/);
    assert.equal(problem.message, '"LEVEL" can only be used on a class feature.');
  }
  const terms = "a whole number or one of STR, DEX, CON, INT, WIS, CHA, PROF, SPELL, FINESSE";
  rejects(feature({ rolls: [{ kind: "heal", dice: "1d4", formula: ["LUCK"] }] }), "rolls[0].formula[0]", `${terms}, LEVEL.`);
  rejects(card({ rolls: [{ kind: "heal", dice: "1d4", formula: ["LUCK"] }] }), "rolls[0].formula[0]", `${terms}.`);
});

test("a deck's character can give class levels, from 1 to 20 in all", () => {
  const withLevels = (classLevels: unknown) => checkDeck({ ...deck, character: { ...(deck.character as Data), classLevels } });
  accepts(checkDeck(deck));
  accepts(withLevels({ fighter: 3 }));
  accepts(withLevels({ fighter: 3, rogue: 2, wizard: 15 }));
  for (const level of [0, 21, 1.5]) {
    says(withLevels({ fighter: level }), "character.classLevels.fighter", `${level} isn't accepted. Use a whole number from 1 to 20.`);
  }
  says(withLevels({ artificer: 3 }), "character.classLevels.artificer", "isn't part of the format.");
  says(withLevels({ fighter: 15, rogue: 8 }), "character.classLevels", "adds up to 23, but a character has at most 20 levels.");
  const { problems } = withLevels({ fighter: 15, rogue: 8, bard: 0 });
  assert.deepEqual(problems.map(({ field }) => field).sort(), ["character.classLevels", "character.classLevels.bard"], "no mistake hides another");
});

// Ability kind and condition

const noAction = { actionType: null };
const triggered = { ...noAction, abilityKind: "triggered", condition: "when your attack hits" };
const passive = { ...noAction, abilityKind: "passive" };
/** The three types that can take no action, with no kind given. */
const ABILITIES = { "magic item": item, feat: active, "class feature": feature };

test("any card can say when it applies", () => {
  for (const check of Object.values(ABILITIES)) {
    for (const use of [{ actionType: "action" }, { actionType: "bonus" }, { ...noAction, activationTime: "1 minute" }]) {
      accepts(check(use));
      accepts(check({ ...use, condition: "right after a melee hit" }));
    }
    accepts(check({ actionType: "reaction", condition: "when an attack hits you" }));
    accepts(check(triggered));
    accepts(check(passive));
    accepts(check({ ...passive, condition: "while you wear no armor" }));
  }
  accepts(checkCard({ ...weapon, condition: "while raging" }));
  accepts(card({ condition: "right after a ranged hit" }));
});

test("a card that takes no action says whether it is triggered or passive", () => {
  for (const check of Object.values(ABILITIES)) {
    says(check(noAction), "abilityKind", "missing. Use triggered or passive, because this card takes no action.");
    says(check({ ...noAction, abilityKind: "active" }), "abilityKind", '"active" isn\'t accepted. Use triggered or passive.');
    for (const actionType of ["action", "bonus", "reaction"]) {
      says(check({ ...triggered, actionType }), "abilityKind", "can only be used when actionType is null.");
    }
    says(check({ ...triggered, activationTime: "1 minute" }), "abilityKind", "can't be used with activationTime. Keep one.");
    rejects(check({ actionType: "magic" }), "actionType", '"magic"');
    assert.equal(check({ actionType: "magic" }).problems.length, 1, "nothing is said about a kind that isn't known");
  }
  for (const result of [checkCard({ ...weapon, abilityKind: "passive" }), card({ abilityKind: "triggered" })]) {
    says(result, "abilityKind", "isn't part of the format.");
  }
});

test("triggered cards and reactions need a condition, and a passive one starts with while", () => {
  const react = 'missing. Say when the reaction can be used, such as "when an attack hits you".';
  for (const check of [...Object.values(ABILITIES), card, (changes: Data) => checkCard({ ...weapon, ...changes })]) {
    says(check({ actionType: "reaction" }), "condition", react);
    rejects(check({ actionType: "action", condition: " " }), "condition", "text that isn't blank");
  }
  for (const check of Object.values(ABILITIES)) {
    says(check({ ...noAction, abilityKind: "triggered" }), "condition", 'missing. Say what triggers it, such as "when your attack hits".');
    for (const condition of ["when you wear no armor", "if you wear no armor", "whilea"]) {
      says(check({ ...passive, condition }), "condition", 'must start with "while" on a passive card, or be left out if it is always on.');
    }
    says(check({ ...passive, condition: "" }), "condition", '"" isn\'t accepted. Use text that isn\'t blank.');
  }
});
