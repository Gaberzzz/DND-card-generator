import assert from "node:assert/strict";
import { test } from "node:test";
import { renderCards } from "../src/render.ts";
import type { Card, Roll } from "../src/schema.ts";
import { entries, spell, weapon } from "./helpers/print-cards.ts";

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

test("text that is too long is an error in every zone", async () => {
  await rejects(spell({ name: "Protection from Every Evil and All the Good" }), "title bar", "tall", "name");
  await rejects(spell({ typeLine: long(30) }), "type line", "tall", "typeLine");
  await rejects(spell({ rolls: [{ kind: "auto", dice: "1d4", damageType: "fire", count: 2, countLabel: long(12) }] }), "rolls", "wide", "countLabel");
  await rejects(spell({ summary: long(80) }), "text", "tall", "summary", "tip");
  await rejects(spell({ duration: long(20) }), "footer", "tall", "range", "duration");
});

test("one word wider than its zone is an error", async () => {
  const word = "W".repeat(40);
  await rejects(spell({ name: word }), "title bar", "wide");
  await rejects(spell({ summary: word }), "text", "wide");
  await rejects(spell({ typeLine: word }), "type line", "wide");
  await rejects(spell({ range: word }), "footer", "wide");
});

test("text can't run into the text beside it", async () => {
  // Either would fit in the zone if nothing were beside it.
  await rejects(spell({ actionType: undefined, castingTime: "1 minute while standing still", name: "Transmogrification" }), "title bar", "wide", "castingTime");
  await rejects(weapon({ rolls: [{ ...attack, formula: ["STR", "DEX", "CON", "INT", "WIS", "CHA"] }, attack] }), "rolls", "wide", "formula");
  await rejects(weapon({ rolls: [attack, { ...attack, formula: ["STR", "DEX", "CON", "INT", "WIS", "CHA"] }] }), "rolls", "wide");
});

test("the overflow is measured", async () => {
  // Lines of 7 pt text are 7 × 1.15 pt apart, which is 2.84 mm. Five fit in 16 mm.
  const lines = (count: number) => spell({ tip: undefined, summary: Array(count).fill("a").join("\n") });
  assert.deepEqual(await errorsFor(lines(5)), []);
  const height = 7 * 1.15 * (25.4 / 72);
  for (const count of [6, 9]) {
    const size = await rejects(lines(count), "text", "tall");
    assert.ok(Math.abs(size - (count * height - 16)) <= 0.1, `${count} lines are ${size} mm too tall`);
  }
});

test("mistakes in several cards are all reported, in deck order and from top to bottom", async () => {
  const errors = await errorsFor(
    spell({ summary: long(80), name: "W".repeat(40) }), weapon(), weapon({ typeLine: long(30), summary: "漢" }),
  );
  assert.deepEqual(errors.map(({ file, field }) => [file, field]), [
    ["card-1.json", "title bar"], ["card-1.json", "text"], ["card-3.json", ""], ["card-3.json", "type line"],
  ]);
});

test("copies of a card give one error", async () => {
  const [entry] = entries(spell({ summary: long(80) }));
  const { errors } = await renderCards([{ ...entry, qty: 12 }]);
  assert.equal(errors.length, 1);
});

test("a character the card fonts don't have is an error", async () => {
  const roll: Roll = { kind: "auto", dice: "1d4", damageType: "fire", count: 2, countLabel: "łuki" };
  for (const [card, character] of [
    [spell({ name: "Zażółć" }), "ż"], [spell({ summary: "漢" }), "漢"], [spell({ rolls: [roll] }), "ł"],
    [spell({ tip: "🔥" }), "🔥"],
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
