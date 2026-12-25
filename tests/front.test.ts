import assert from "node:assert/strict";
import { test } from "node:test";
import { describeFront } from "../src/front.ts";
import type { Roll, Term } from "../src/schema.ts";
import { TEST_CARDS, spell, weapon } from "./helpers/print-cards.ts";

const roll = (value: Roll) => describeFront(spell({ rolls: [value] })).rolls[0];
const label = (...formula: Term[]) => roll({ kind: "attack", formula }).label;

test("the six test cards", () => {
  const d20 = { before: "", dice: "d20", circle: true, after: "" };
  const plain = { before: "", circle: false, after: "" };
  const spellCard = { badges: [], artLabel: "Spell" };
  assert.deepEqual(TEST_CARDS.map(({ card }) => describeFront(card)), [
    {
      name: "Longsword", action: ["Action"], badges: [], artLabel: "Weapon", typeLine: "Martial melee weapon",
      rolls: [
        { heading: "To hit", ...d20, label: "STR + PROF" },
        { heading: "Slashing damage", before: "", dice: "1d8", circle: true, after: "", label: "STR" },
      ],
      text: ["A reliable blade for one or two hands.", "Versatile.", "Two hands: roll 1d10 instead."],
      footer: "Melee, 5 ft",
    },
    {
      name: "Shortbow", action: ["Action"], badges: [], artLabel: "Weapon", typeLine: "Simple ranged weapon",
      rolls: [
        { heading: "To hit", ...d20, label: "DEX + PROF" },
        { heading: "Piercing damage", before: "", dice: "1d6", circle: true, after: "", label: "DEX" },
      ],
      text: ["A light bow for hitting targets from a distance.", "Ammunition, two-handed.", "Tip: Each attack uses one arrow."],
      footer: "Ranged, 80/320 ft",
    },
    {
      name: "Fire Bolt", action: ["Cantrip,", "action"], ...spellCard, typeLine: "Evocation cantrip",
      rolls: [
        { heading: "To hit", ...d20, label: "SPELL + PROF" },
        { heading: "Fire damage", ...plain, dice: "1d10", label: "no bonus" },
      ],
      text: ["Fire damage to one target.", "Tip: Costs no spell slot."],
      footer: "120 ft, instant",
    },
    {
      name: "Burning Hands", action: ["Level 1,", "action"], ...spellCard, typeLine: "Level 1 evocation",
      rolls: [
        { heading: "DEX save", before: "", dice: "DC", circle: true, after: "", label: "8 + PROF + SPELL" },
        { heading: "Fire damage", ...plain, dice: "3d6", label: "no bonus" },
      ],
      text: ["Everyone in the cone saves.", "On a success: half damage.", "Tip: The cone hits friends too."],
      footer: "Self, 15 ft cone, instant",
    },
    {
      name: "Cure Wounds", action: ["Level 1,", "action"], ...spellCard, typeLine: "Level 1 abjuration",
      rolls: [{ heading: "Healing", before: "", dice: "2d8", circle: true, after: "", label: "SPELL" }],
      text: ["Heal one creature you touch.", "Tip: You can heal yourself."],
      footer: "Touch, instant",
    },
    {
      name: "Magic Missile", action: ["Level 1,", "action"], ...spellCard, typeLine: "Level 1 evocation",
      rolls: [{ heading: "Force damage", before: "3 darts,", dice: "1d4 + 1", circle: false, after: "each", label: "always hits" }],
      text: ["Three darts that always hit.", "Tip: Split the darts, or aim them all at one target."],
      footer: "120 ft, instant",
    },
  ]);
});

test("formula labels", () => {
  assert.equal(label("STR", -1), "STR − 1");
  assert.equal(label(-1, "STR", 2), "−1 + STR + 2");
  assert.equal(label("FINESSE", "PROF"), "higher STR/DEX + PROF");
});

test("a count goes around the dice", () => {
  const rays = { count: 3, countLabel: "rays" };
  assert.deepEqual(roll({ kind: "damage", dice: "2d6", damageType: "fire", ...rays }), {
    heading: "Fire damage", before: "3 rays,", dice: "2d6", circle: false, after: "each", label: "no bonus",
  });
  assert.deepEqual(roll({ kind: "heal", dice: "1d4", formula: ["SPELL"], count: 2, countLabel: "berries" }), {
    heading: "Healing", before: "2 berries,", dice: "1d4", circle: true, after: "each", label: "SPELL",
  });
});

test("action types and casting times", () => {
  const { actionType, ...slow } = spell({ level: 3 });
  assert.deepEqual(describeFront(weapon({ actionType: "bonus" })).action, ["Bonus action"]);
  assert.deepEqual(describeFront(weapon({ actionType: "reaction" })).action, ["Reaction"]);
  assert.deepEqual(describeFront(spell({ actionType: "bonus" })).action, ["Cantrip,", "bonus action"]);
  assert.deepEqual(describeFront({ ...slow, castingTime: "1 minute" } as typeof slow & { type: "spell" } as never).action, ["Level 3,", "1 minute"]);
  assert.deepEqual(describeFront({ ...slow, castingTime: "One hour" } as never).action, ["Level 3,", "one hour"]);
});

test("badges, footers and text lines", () => {
  assert.deepEqual(describeFront(spell({ concentration: true })).badges, ["Concentration"]);
  assert.deepEqual(describeFront(spell({ ritual: true })).badges, ["Ritual"]);
  assert.deepEqual(describeFront(spell({ concentration: true, ritual: true })).badges, ["Concentration", "Ritual"]);
  assert.equal(describeFront(weapon({ range: { normal: 10, long: null }, properties: ["reach"] })).footer, "Melee, 10 ft");
  assert.equal(describeFront(weapon({ range: { normal: 20, long: 60 }, properties: ["thrown"] })).footer, "Thrown, 20/60 ft");
  assert.deepEqual(describeFront(weapon({ properties: [], altDamage: undefined })).text, ["A reliable blade for one or two hands."]);
  const save = spell({ tip: undefined, rolls: [{ kind: "save", ability: "WIS", onSuccess: "none", formula: [8] }] });
  assert.deepEqual(describeFront(save).text, ["Fire damage to one target.", "On a success: no effect."]);
  assert.deepEqual(describeFront(spell({ rolls: [] })).rolls, []);
});
