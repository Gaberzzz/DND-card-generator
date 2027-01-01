import assert from "node:assert/strict";
import { test } from "node:test";
import { renderCards } from "../src/render.ts";
import type { Card, Character, Roll } from "../src/schema.ts";
import { readPdf } from "./helpers/read-pdf.ts";
import { classFeature, entries, feat, magicItem, spell, weapon } from "./helpers/print-cards.ts";

const long = (words: number) => Array(words).fill("word").join(" ");

async function errorsFor(...cards: Card[]) {
  const { errors, pdfs } = await renderCards(entries(...cards));
  assert.equal(pdfs === undefined, errors.length > 0, "PDFs only without errors");
  return errors;
}

/** Checks that there is one error, in this zone, and returns its size in millimetres. */
async function rejects(card: Card, zone: string, way: "tall" | "wide", ...parts: string[]) {
  const errors = await errorsFor(card);
  assert.deepEqual(errors.map(({ file, field }) => [file, field]), [["card-1.json", zone]]);
  const [, size, actual] = errors[0].message.match(/^(\d+\.\d) mm too (tall|wide)( and .*)?\. Shorten /) ?? [];
  assert.equal(actual, way, errors[0].message);
  for (const part of parts) assert.ok(errors[0].message.includes(part), `"${errors[0].message}" should include ${part}`);
  return Number(size);
}

const attack: Roll = { kind: "attack", formula: ["STR"] };

test("text that is too long is an error in every front zone", async () => {
  const name = await errorsFor(spell({ name: "Protection from Every Evil and All the Good" }));
  assert.deepEqual(name.map(({ field }) => field), ["front title bar", "back title bar"]);
  assert.match(name[0].message, /^\d+\.\d mm too wide\. Shorten name\.$/);
  await rejects(spell({ typeLine: long(30) }), "front type line", "tall", "typeLine");
  await rejects(spell({ rolls: [{ kind: "auto", dice: "1d4", damageType: "fire", count: 2, countLabel: long(12) }] }), "front rolls", "wide", "countLabel");
  await rejects(spell({ summary: long(80) }), "front text", "tall", "summary", "tip");
  await rejects(spell({ duration: long(20) }), "front footer", "tall", "range", "duration");
});

test("a long name shrinks to fit on one line, but not below 8 pt", async () => {
  const print = async (name: string) => {
    const { pdfs, errors } = await renderCards(entries(spell({ name })));
    return { errors, sizes: pdfs && [pdfs.fronts, pdfs.backs].map(async (pdf) => (await readPdf(pdf))[0].texts.find(({ text }) => text === name)!.size / (25.4 / 72)) };
  };
  for (const [name, smallest, largest] of [["Fire Bolt", 9.99, 10.01], ["Protection from Evil and Good", 8.4, 8.5]] as const) {
    const { errors, sizes } = await print(name);
    assert.deepEqual(errors, []);
    for (const size of await Promise.all(sizes!)) assert.ok(size >= smallest && size <= largest, `${name} is ${size} pt`);
  }
  const { errors } = await print("Protection from Evil and Good Folk");
  assert.deepEqual(errors.map(({ field }) => field), ["front title bar", "back title bar"]);
});

test("one word wider than its zone is an error", async () => {
  const word = "W".repeat(40);
  await rejects(spell({ summary: word }), "front text", "wide");
  await rejects(spell({ typeLine: word }), "front type line", "wide");
  await rejects(spell({ range: word }), "front footer", "wide");
});

test("text that is too long is an error in every back zone", async () => {
  // A name has the same space on both sides, so this has both errors.
  const names = await errorsFor(spell({ name: "W".repeat(40) }));
  assert.deepEqual(names.map(({ field }) => field), ["front title bar", "back title bar"]);
  assert.match(names[1].message, /^\d+\.\d mm too wide\. Shorten name\.$/);
  await rejects(spell({ rules: long(400) }), "back rules", "tall", "Shorten rules or scaling.");
  await rejects(spell({ id: Array(30).fill("word").join("-") }), "back footer", "tall", "Shorten id.");
  await rejects(spell({ rules: "W".repeat(40) }), "back rules", "wide");
  await rejects(spell({ id: "w".repeat(80) }), "back footer", "wide", "id");
});

test("only fields that the back has are named", async () => {
  const rules = long(400);
  await rejects(spell({ rules, scaling: undefined }), "back rules", "tall", "Shorten rules.");
  await rejects(spell({ rules, components: { v: true, s: true, m: "a coin" } }), "back rules", "tall", "Shorten rules, scaling or components.m.");
  await rejects(weapon({ rules }), "back rules", "tall", "Shorten rules or mastery.");
  await rejects(weapon({ rules, mastery: undefined }), "back rules", "tall", "Shorten rules.");
});

test("the overflow on a back is measured", async () => {
  const lines = (count: number) => weapon({ mastery: undefined, rules: Array(count).fill("a").join("\n") });
  const height = 7 * 1.15 * (25.4 / 72);
  assert.deepEqual(await errorsFor(lines(23)), []);
  const size = await rejects(lines(25), "back rules", "tall");
  assert.ok(Math.abs(size - (25 * height - 67)) <= 0.1, String(size));
});

test("text can't run into the text beside it", async () => {
  // Either would fit in the zone if nothing were beside it.
  await rejects(spell({ actionType: undefined, castingTime: "1 minute while standing still", condition: "when something happens nearby" }), "front ability banner", "wide", "Shorten condition or castingTime.");
  await rejects(weapon({ rolls: [{ ...attack, formula: ["STR", "DEX", "CON", "INT", "WIS", "CHA"] }, attack] }), "front rolls", "wide", "formula");
  await rejects(weapon({ rolls: [attack, { ...attack, formula: ["STR", "DEX", "CON", "INT", "WIS", "CHA"] }] }), "front rolls", "wide");
});

test("the overflow is measured", async () => {
  // Lines of 7 pt text are 7 × 1.15 pt apart, which is 2.84 mm. Five fit in 16 mm.
  const lines = (count: number) => spell({ tip: undefined, summary: Array(count).fill("a").join("\n") });
  assert.deepEqual(await errorsFor(lines(5)), []);
  const height = 7 * 1.15 * (25.4 / 72);
  for (const count of [6, 9]) {
    const size = await rejects(lines(count), "front text", "tall");
    assert.ok(Math.abs(size - (count * height - 16)) <= 0.1, `${count} lines are ${size} mm too tall`);
  }
});

test("mistakes in several cards are all reported, in deck order and from top to bottom", async () => {
  const errors = await errorsFor(
    spell({ summary: long(80), rules: long(400), id: "w".repeat(80), name: "W".repeat(40) }),
    weapon(),
    weapon({ typeLine: long(30), summary: "漢", rules: `漢 ${long(400)}` }),
    spell({ summary: long(80) }),
    weapon({ rules: long(400) }),
  );
  assert.deepEqual(errors.map(({ file, field }) => [file, field]), [
    ["card-1.json", "front title bar"], ["card-1.json", "front text"],
    ["card-1.json", "back title bar"], ["card-1.json", "back rules"], ["card-1.json", "back footer"],
    ["card-3.json", ""], ["card-3.json", "front type line"], ["card-3.json", "back rules"],
    ["card-4.json", "front text"], ["card-5.json", "back rules"],
  ]);
});

test("copies of a card give one error for each side", async () => {
  const [entry] = entries(spell({ summary: long(80), rules: long(400) }));
  const { errors } = await renderCards([{ ...entry, qty: 12 }]);
  assert.deepEqual(errors.map(({ field }) => field), ["front text", "back rules"]);
});

test("a character the card fonts don't have is an error", async () => {
  const roll: Roll = { kind: "auto", dice: "1d4", damageType: "fire", count: 2, countLabel: "łuki" };
  for (const [card, character] of [
    [spell({ name: "Zażółć" }), "ż"], [spell({ summary: "漢" }), "漢"], [spell({ rolls: [roll] }), "ł"],
    [spell({ tip: "🔥" }), "🔥"], [spell({ rules: "漢" }), "漢"], [spell({ scaling: "漢" }), "漢"],
    [spell({ components: { v: true, s: true, m: "漢" } }), "漢"], [weapon({ mastery: { name: "漢", text: "漢" } }), "漢"],
    [spell({ summary: "漢", rules: "漢" }), "漢"],
  ] as const) {
    const [error, ...others] = await errorsFor(card);
    assert.deepEqual(others, []);
    assert.equal(error.file, "card-1.json");
    assert.ok(error.message.includes(`"${character}"`), error.message);
  }
});

test("accents, fractions and curly quotes are fine", async () => {
  const text = "Café cafe\u0301 − ½ ’“”—… ×";
  assert.deepEqual(await errorsFor(spell({ name: "Élan’s Ünion", summary: text, tip: "One\ttab\nand a line." })), []);
});

// Filled decks

const WIZARD: Character = {
  modifiers: { STR: -1, DEX: 2, CON: 1, INT: 3, WIS: 1, CHA: 0 },
  proficiency: 2,
  spellAbility: "INT",
  proficientWeapons: ["shortbow"],
};
const filledErrors = async (...cards: Card[]) => (await renderCards(entries(...cards), {}, undefined, WIZARD)).errors;

test("a number too wide for its circle is an error, in a filled deck only", async () => {
  const huge = weapon({ rolls: [{ kind: "attack", formula: ["STR", 99990] }] });
  const errors = await filledErrors(huge);
  assert.deepEqual(errors.map(({ file, field }) => [file, field]), [["card-1.json", "front rolls"]]);
  assert.match(errors[0].message,
    /^the number 99989 is \d+\.\d mm too wide for its circle\. Check formula and the deck's character\.$/);
  assert.ok(Number(errors[0].message.match(/(\d+\.\d) mm/)![1]) > 0);
  assert.deepEqual(await errorsFor(huge), [], "a blank deck has nothing in the circle");
});

test("every total from −5 to 30 fits, and so does −100", async () => {
  const totals = [...Array.from({ length: 36 }, (_, i) => i - 5), -100];
  const cards = totals.map((value) => weapon({ rolls: [{ kind: "attack", formula: ["STR", value + 1] }] }));
  assert.deepEqual(await filledErrors(...cards), []);
});

test("copies of a card with a number too wide give one error", async () => {
  const [entry] = entries(weapon({ rolls: [{ kind: "attack", formula: [99999] }] }));
  const { errors } = await renderCards([{ ...entry, qty: 3 }], {}, undefined, WIZARD);
  assert.equal(errors.length, 1);
});

test("a label too wide for its roll is an error that names formula", async () => {
  const errors = await filledErrors(weapon({
    rolls: [{ kind: "attack", formula: ["FINESSE", 1, "PROF"] }, { kind: "damage", dice: "1d8", damageType: "slashing", formula: ["STR"] }],
  }));
  assert.deepEqual(errors.map(({ field }) => field), ["front rolls"]);
  assert.match(errors[0].message, /mm too wide\. Shorten .*formula/);
});

test("a circle error comes after the rolls zone's own error and before later zones", async () => {
  const errors = await filledErrors(weapon({
    summary: long(80),
    rolls: [
      { kind: "attack", formula: [99999] },
      { kind: "damage", dice: "1d4", damageType: "fire", formula: ["STR"], count: 2, countLabel: long(12) },
    ],
  }));
  assert.deepEqual(errors.map(({ field, message }) => [field, message.startsWith("the number")]), [
    ["front rolls", false], ["front rolls", true], ["front text", false],
  ]);
});

test("an icon counts when its zone is checked", async () => {
  // The banner's icon takes 3.4 mm with its gap.
  assert.deepEqual(await errorsFor(spell({ condition: "W".repeat(17) })), []);
  const condition = "W".repeat(18);
  const size = await rejects(spell({ condition }), "front ability banner", "wide", "Shorten condition.");
  assert.ok(size > 0 && size < 3.4, `${size} mm too wide`);
  // The same words without the action's icon, from a casting time, fit.
  assert.deepEqual(await errorsFor(spell({ condition, actionType: undefined, castingTime: "Action" })), []);
});

test("the banner's overflow names the condition, or a time that the banner prints", async () => {
  const zone = "front ability banner";
  const sixty = "when something happens that takes sixty letters to describe.";
  assert.equal(sixty.length, 60);
  for (const card of [weapon, spell, magicItem, feat, classFeature] as ((changes: object) => Card)[]) {
    await rejects(card({ actionType: "bonus", condition: sixty }), zone, "wide", "Shorten condition.");
  }
  await rejects(spell({ actionType: undefined, castingTime: "W".repeat(25) }), zone, "wide", "Shorten castingTime.");
  await rejects(feat({ activationTime: "1 minute", condition: sixty }), zone, "wide", "Shorten condition or activationTime.");
  await rejects(classFeature({ actionType: null, abilityKind: "passive", condition: `while ${sixty}` }), zone, "wide", "Shorten condition.");
  // The longest on a supplied card, Counterspell's.
  assert.deepEqual(await errorsFor(spell({ actionType: "reaction", condition: "when you see a creature cast a spell" })), []);
});

test("overflow on a mini card is measured on the mini card", async () => {
  const card = spell({ tip: undefined, summary: Array(9).fill("a").join("\n") });
  const sizeOf = async (size: "standard" | "mini") => {
    const { errors } = await renderCards(entries(card), { size });
    assert.equal(errors.length, 1);
    assert.equal(errors[0].field, "front text");
    return Number(errors[0].message.match(/^(\d+\.\d) mm too tall/)![1]);
  };
  const [standard, mini] = [await sizeOf("standard"), await sizeOf("mini")];
  assert.ok(Math.abs(mini - 0.75 * standard) <= 0.1, `${mini} mm on a mini card, ${standard} mm on a standard one`);
});

test("a magic item's overflow names the fields it has", async () => {
  await rejects(magicItem({ actionType: null, activationTime: "W".repeat(25) }), "front ability banner", "wide", "Shorten activationTime.");
  await rejects(magicItem({ summary: long(80) }), "front text", "tall", "Shorten summary.");
  await rejects(magicItem({ summary: long(80), tip: "Rest." }), "front text", "tall", "Shorten summary or tip.");
  await rejects(magicItem({ range: long(10), duration: long(20), singleUse: true }), "front footer", "tall", "Shorten range or duration.");
  await rejects(magicItem({ rules: long(400) }), "back rules", "tall", "Shorten rules.");
  await rejects(magicItem({ rules: long(400), attunement: true, charges: { max: 3, regain: null } }), "back rules", "tall", "Shorten rules.");
  await rejects(magicItem({ rules: long(400), attunement: "a bard", charges: { max: 3, regain: "At dawn." } }),
    "back rules", "tall", "Shorten rules, attunement or charges.regain.");
});

test("the longest type line and an empty footer fit", async () => {
  assert.deepEqual(await errorsFor(magicItem({ category: "wondrous item", rarity: "very rare" }), magicItem({ category: "wondrous item", rarity: "legendary" })), []);
});

test("a feat's overflow names the fields it has", async () => {
  await rejects(feat({ activationTime: "W".repeat(25) }), "front ability banner", "wide", "Shorten activationTime.");
  await rejects(feat({ rolls: [{ kind: "named", heading: long(30), dice: "1d20" }] }), "front rolls", "wide", "Shorten heading, dice or formula.");
  await rejects(feat({ rolls: [{ kind: "damage", dice: "1d4", damageType: "fire", count: 2, countLabel: long(12) }] }), "front rolls", "wide", "Shorten dice, formula or countLabel.");
  await rejects(feat({ summary: long(80), tip: "Rest." }), "front text", "tall", "Shorten summary or tip.");
  await rejects(feat({ range: long(10), uses: long(20) }), "front footer", "tall", "Shorten range or uses.");
  await rejects(feat({ uses: long(30) }), "front footer", "tall", "Shorten uses.");
  await rejects(feat({ rules: long(400) }), "back rules", "tall", "Shorten rules.");
  await rejects(feat({ rules: long(400), prerequisite: "Level 4+" }), "back rules", "tall", "Shorten rules or prerequisite.");
  assert.deepEqual(await errorsFor(feat({ category: "fighting style" })), [], "the longest type line and an empty footer fit");
});

test("a class feature's overflow names the fields it has", async () => {
  await rejects(classFeature({ subclass: "W".repeat(30) }), "front type line", "wide", "Shorten subclass.");
  await rejects(classFeature({ actionType: null, activationTime: "W".repeat(25) }), "front ability banner", "wide", "Shorten activationTime.");
  await rejects(classFeature({ rolls: [{ kind: "named", heading: long(30), dice: "1d6" }] }), "front rolls", "wide", "Shorten heading, dice or formula.");
  await rejects(classFeature({ summary: long(80), scaling: "More at 5." }), "front text", "tall", "Shorten summary or scaling.");
  await rejects(classFeature({ summary: long(80), scaling: "More at 5.", tip: "Rest." }), "front text", "tall", "Shorten summary, scaling or tip.");
  await rejects(classFeature({ range: long(10), uses: long(20) }), "front footer", "tall", "Shorten range or uses.");
  await rejects(classFeature({ rules: long(400) }), "back rules", "tall", "Shorten rules.");
  await rejects(classFeature({ rules: long(400), scaling: "More at 5." }), "back rules", "tall", "Shorten rules or scaling.");
  assert.deepEqual(await errorsFor(classFeature({ class: "fighter", level: 3, subclass: "Champion", actionType: null })), [],
    "Level 3 Fighter, Champion and an empty footer fit");
});
