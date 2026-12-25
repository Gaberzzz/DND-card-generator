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
