// The supplied cards' ability kinds and conditions, written out again from the tables in
// specs/011-ability-banner/spec.md.

import assert from "node:assert/strict";
import { glob, readFile } from "node:fs/promises";
import { test } from "node:test";
import { checkCard } from "../src/schema.ts";
import type { Card } from "../src/schema.ts";

/** Table A's triggered cards. */
const TRIGGERED: Record<string, string> = {
  "dread-ambusher": "on your first turn of a fight",
  "open-hand-technique": "when a Flurry of Blows strike hits",
  "reckless-attack": "on your first attack of your turn",
  "sneak-attack": "when your attack hits",
  "song-of-rest": "when allies take a Short Rest",
  "alert": "when you roll Initiative",
  "boon-of-fate": "after a d20 roll near you",
  "grappler": "when your Unarmed Strike hits",
  "the-fifth-string": "when you cast a one-target spell",
  "the-unanimous-coin": "when a fight starts",
  "the-unfinished-lesson": "when your Unarmed Strike hits",
};

/** Table A's passive cards. `null` means always on. */
const PASSIVE: Record<string, string | null> = {
  "assassin-bonus-proficiencies": null,
  "expertise-rogue": null,
  "favored-enemy-2014": null,
  "improved-critical": null,
  "jack-of-all-trades": null,
  "ki": null,
  "thieves-cant": null,
  "umbral-sight": null,
  "archery": null,
  "crossbow-expert": null,
  "magic-initiate": null,
  "mobile-2014": null,
  "speedy": null,
  "assassinate": "while the target hasn't had a turn",
  "danger-sense": "while you aren't Incapacitated",
  "unarmored-defense-barbarian": "while you wear no armor",
  "unarmored-defense-monk": "while you have no armor or Shield",
  "unarmored-movement": "while you have no armor or Shield",
  "cloak-of-protection": "while you wear it",
};

/** Table B. */
const REACTIONS: Record<string, string> = {
  "deflect-missiles": "when a ranged weapon hits you",
  "uncanny-dodge": "when an attacker you see hits you",
  "counterspell": "when you see a creature cast a spell",
  "feather-fall": "when a creature falls",
  "hellish-rebuke": "when a creature you see hurts you",
  "shield": "when an attack hits you",
};

/** Table C: bonus actions with a condition. */
const ACTIVE: Record<string, string> = {
  "divine-smite": "right after a melee hit",
  "ensnaring-strike": "right after a weapon hit",
  "hail-of-thorns": "right after a ranged hit",
  "searing-smite": "right after a melee hit",
  "shining-smite": "right after a melee hit",
  "flurry-of-blows": "right after the Attack action",
  "storm-aura-sea": "while raging",
  "crossbow-expert-2014": "after a one-handed attack",
  "boon-of-the-night-spirit": "in Dim Light or Darkness",
  "puddles-cork": "when you rage",
};

/** The summaries that no longer repeat what the banner says, from research.md. Feather Fall kept its own. */
const SUMMARIES: Record<string, string> = {
  "assassinate": "Your attacks against it have Advantage. Any hit against a Surprised creature is a Critical Hit.",
  "danger-sense": "Advantage on every DEX saving throw, even against danger you can't see.",
  "dread-ambusher": "+10 ft Speed and one extra weapon attack with the Attack action. You also add WIS to every Initiative roll.",
  "open-hand-technique": "Knock the target Prone (DEX save), push it 15 ft (STR save), or stop its Reactions.",
  "reckless-attack": "You can gain Advantage on STR attack rolls until your next turn starts. Attacks against you have Advantage for just as long.",
  "sneak-attack": "Once per turn, with a Finesse or Ranged weapon. You need Advantage, or an ally next to the target and no Disadvantage.",
  "song-of-rest": "Each ally who spends Hit Dice and hears your music regains extra Hit Points.",
  "unarmored-defense-barbarian": "Your AC is 10 + DEX + CON. You can still use a Shield.",
  "unarmored-defense-monk": "Your AC is 10 + DEX + WIS.",
  "unarmored-movement": "Your Speed increases by 10 ft.",
  "alert": "The roll includes your Proficiency Bonus. After rolling, you can swap Initiative with a willing ally.",
  "boon-of-fate": "Whether it succeeds or fails, add 2d4 to the roll or subtract it. It can be your roll or another creature's.",
  "grappler": "Once per turn, the hit can both deal damage and grapple. You have Advantage on attack rolls against a creature you grapple.",
  "cloak-of-protection": "+1 to your Armor Class and to every saving throw.",
  "the-fifth-string": "The spell echoes onto a second target for free. Roll a d6: 3–6 you choose, 1–2 a random creature in range.",
  "the-unanimous-coin": "Everyone closes their eyes and votes: thumbs up to share, thumbs down to be greedy.",
  "the-unfinished-lesson": "Once per turn, say \"Again\" to start a pile of 1d6. Each hit adds 1d6, up to 5d6. A miss deals the pile to you.",
  "deflect-missiles": "Reduce the attack's damage. At 0, catch the missile and spend 1 ki to throw it back.",
  "uncanny-dodge": "Halve the attack's damage against you.",
  "counterspell": "The creature saves, or its spell fails.",
  "hellish-rebuke": "The creature is engulfed in flames.",
  "shield": "Gain +5 AC until your next turn starts.",
  "divine-smite": "Add radiant damage to the hit. Works with a melee weapon or an Unarmed Strike.",
  "ensnaring-strike": "On a failure, the target is Restrained by thorny vines.",
  "hail-of-thorns": "The target and everyone within 5 ft of it save.",
  "searing-smite": "The target burns, taking 1d6 fire at the start of each of its turns.",
  "shining-smite": "The target glows, and attacks against it have Advantage.",
  "flurry-of-blows": "Spend 1 ki to make two Unarmed Strikes instead of one.",
  "storm-aura-sea": "Choose one other creature in your aura when you enter the rage, and as a Bonus Action on later turns.",
  "crossbow-expert-2014": "Fire a hand crossbow. You also ignore crossbow loading, and fire within 5 ft of an enemy without Disadvantage.",
  "boon-of-the-night-spirit": "Turn Invisible until you act. While you're there, you also resist all damage except Psychic and Radiant.",
  "puddles-cork": "Pull the cork and your aura deals 2d6. Each turn, roll a d6: 1–2 Puddle picks the nearest creature, 3–4 you stay in control, 5–6 one extra attack.",
};

const CARDS = new Map<string, Card>();
for await (const file of glob("cards/*/*.json")) {
  const { value, problems } = checkCard(JSON.parse(await readFile(file, "utf8")));
  assert.deepEqual(problems, [], file);
  CARDS.set(value!.id, value!);
}

const withField = (field: "abilityKind" | "condition") =>
  Object.fromEntries([...CARDS.values()].filter((card) => field in card).map((card) => [card.id, (card as Record<string, unknown>)[field]]));

test("only the cards that take no action give a kind, and it is the one in the spec", () => {
  assert.equal(CARDS.size, 350);
  assert.deepEqual(withField("abilityKind"), {
    ...Object.fromEntries(Object.keys(TRIGGERED).map((id) => [id, "triggered"])),
    ...Object.fromEntries(Object.keys(PASSIVE).map((id) => [id, "passive"])),
  });
});

test("every condition is the one in the spec, and no other card has one", () => {
  const passive = Object.entries(PASSIVE).filter(([, condition]) => condition !== null);
  assert.deepEqual(withField("condition"), { ...TRIGGERED, ...Object.fromEntries(passive), ...REACTIONS, ...ACTIVE });
  assert.equal(Object.keys(withField("condition")).length, 33);
  for (const id of Object.keys(REACTIONS)) assert.equal(CARDS.get(id)!.actionType, "reaction", id);
});

test("the cards with a condition have the summaries in the spec", () => {
  assert.equal(Object.keys(SUMMARIES).length, 32);
  for (const [id, summary] of Object.entries(SUMMARIES)) assert.equal(CARDS.get(id)!.summary, summary, id);
});
