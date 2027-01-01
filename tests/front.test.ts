import assert from "node:assert/strict";
import { test } from "node:test";
import { describeFront } from "../src/front.ts";
import type { Character, FeatRoll, Roll, Term, Weapon } from "../src/schema.ts";
import { TEST_CARDS, classFeature, feat, magicItem, spell, weapon } from "./helpers/print-cards.ts";

const roll = (value: Roll) => describeFront(spell({ rolls: [value] })).rolls[0];
const label = (...formula: Term[]) => roll({ kind: "attack", formula }).label;

test("the six test cards", () => {
  const d20 = { before: "", dice: "d20", circle: true, after: "" };
  const plain = { before: "", circle: false, after: "" };
  const spellCard = { badges: [], artLabel: "Spell" };
  const fronts = TEST_CARDS.map(({ card }) => {
    const { noRolls, ...front } = describeFront(card);
    assert.equal(noRolls, "No roll needed");
    return front;
  });
  assert.deepEqual(fronts, [
    {
      name: "Longsword", banner: { words: "Action" }, badges: [], artLabel: "Weapon", typeLine: "Martial melee weapon",
      rolls: [
        { heading: "To hit", ...d20, label: "STR + PROF" },
        { heading: "Slashing damage", before: "", dice: "1d8", circle: true, after: "", label: "STR" },
      ],
      text: ["A reliable blade for one or two hands.", "Versatile.", "Two hands: roll 1d10 instead."],
      footer: "Melee, 5 ft",
      look: { bar: "weapon", typeIcon: "weapon", kind: "active", bannerIcon: "action" },
    },
    {
      name: "Shortbow", banner: { words: "Action" }, badges: [], artLabel: "Weapon", typeLine: "Simple ranged weapon",
      rolls: [
        { heading: "To hit", ...d20, label: "DEX + PROF" },
        { heading: "Piercing damage", before: "", dice: "1d6", circle: true, after: "", label: "DEX" },
      ],
      text: ["A light bow for hitting targets from a distance.", "Ammunition, two-handed.", "Tip: Each attack uses one arrow."],
      footer: "Ranged, 80/320 ft",
      look: { bar: "weapon", typeIcon: "weapon", kind: "active", bannerIcon: "action" },
    },
    {
      name: "Fire Bolt", banner: { words: "Action" }, ...spellCard, typeLine: "Evocation cantrip",
      rolls: [
        { heading: "To hit", ...d20, label: "SPELL + PROF" },
        { heading: "Fire damage", ...plain, dice: "1d10", label: "no bonus" },
      ],
      text: ["Fire damage to one target.", "Tip: Costs no spell slot."],
      footer: "120 ft, instant",
      look: { bar: "evocation", typeIcon: "evocation", kind: "active", bannerIcon: "action" },
    },
    {
      name: "Burning Hands", banner: { words: "Action" }, ...spellCard, typeLine: "Level 1 evocation",
      rolls: [
        { heading: "DEX save", before: "", dice: "DC", circle: true, after: "", label: "8 + PROF + SPELL" },
        { heading: "Fire damage", ...plain, dice: "3d6", label: "no bonus" },
      ],
      text: ["Everyone in the cone saves.", "On a success: half damage.", "Tip: The cone hits friends too."],
      footer: "Self, 15 ft cone, instant",
      look: { bar: "evocation", typeIcon: "evocation", kind: "active", bannerIcon: "action" },
    },
    {
      name: "Cure Wounds", banner: { words: "Action" }, ...spellCard, typeLine: "Level 1 abjuration",
      rolls: [{ heading: "Healing", before: "", dice: "2d8", circle: true, after: "", label: "SPELL" }],
      text: ["Heal one creature you touch.", "Tip: You can heal yourself."],
      footer: "Touch, instant",
      look: { bar: "abjuration", typeIcon: "abjuration", kind: "active", bannerIcon: "action" },
    },
    {
      name: "Magic Missile", banner: { words: "Action" }, ...spellCard, typeLine: "Level 1 evocation",
      rolls: [{ heading: "Force damage", before: "3 darts,", dice: "1d4 + 1", circle: false, after: "each", label: "always hits" }],
      text: ["Three darts that always hit.", "Tip: Split the darts, or aim them all at one target."],
      footer: "120 ft, instant",
      look: { bar: "evocation", typeIcon: "evocation", kind: "active", bannerIcon: "action" },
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

test("the banner's words, condition, kind and icon", () => {
  const banner = (card: Parameters<typeof describeFront>[0], character?: Character) => {
    const { banner: shown, look } = describeFront(card, character);
    return [shown, look.kind, look.bannerIcon];
  };
  const condition = "when your attack hits";
  const { actionType: _, ...slow } = spell({ level: 3 });
  for (const card of [weapon, spell, magicItem, feat, classFeature] as ((changes: object) => ReturnType<typeof weapon>)[]) {
    assert.deepEqual(banner(card({ actionType: "action" })), [{ words: "Action" }, "active", "action"]);
    assert.deepEqual(banner(card({ actionType: "bonus", condition })), [{ words: "Bonus action", condition }, "active", "bonus"]);
    assert.deepEqual(banner(card({ actionType: "reaction", condition })), [{ words: "Reaction", condition }, "triggered", "reaction"]);
  }
  assert.deepEqual(banner({ ...slow, castingTime: "one hour" } as never), [{ words: "One hour" }, "active", undefined]);
  for (const card of [magicItem, feat, classFeature] as ((changes: object) => ReturnType<typeof weapon>)[]) {
    const none = { actionType: null, abilityKind: undefined };
    assert.deepEqual(banner(card({ ...none, activationTime: "1 minute", condition })), [{ words: "1 minute", condition }, "active", undefined]);
    for (const uses of [undefined, "Once per turn"]) {
      const triggered = card({ ...none, abilityKind: "triggered", condition, uses });
      assert.deepEqual(banner(triggered), [{ words: "Trigger", condition }, "triggered", "trigger"]);
      const passive = card({ ...none, abilityKind: "passive", uses });
      assert.deepEqual(banner(passive), [{ words: "Passive", condition: "always on" }, "passive", "passive"]);
      for (const shown of [triggered, passive]) assert.deepEqual(banner(shown, WIZARD), banner(shown), "a character changes nothing");
    }
    assert.deepEqual(banner(card({ ...none, abilityKind: "passive", condition: "while raging" }))[0], { words: "Passive", condition: "while raging" });
  }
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

// Filled decks

const WIZARD: Character = {
  modifiers: { STR: -1, DEX: 2, CON: 1, INT: 3, WIS: 1, CHA: 0 },
  proficiency: 2,
  spellAbility: "INT",
  proficientWeapons: ["shortbow"],
};

test("without a character, no roll has a number", () => {
  for (const { card } of TEST_CARDS) {
    assert.ok(describeFront(card).rolls.every((shown) => !("number" in shown)), card.name);
  }
});

test("the starter wizard's numbers", () => {
  const numbers = TEST_CARDS.map(({ card }) => describeFront(card, WIZARD).rolls.map((shown) => shown.number));
  assert.deepEqual(numbers, [
    ["−1", "−1"],
    ["4", "2"],
    ["5", undefined],
    ["13", undefined],
    ["3"],
    [undefined],
  ]);
  const noCircle = TEST_CARDS.flatMap(({ card }) => describeFront(card, WIZARD).rolls.filter((shown) => !shown.circle));
  assert.ok(noCircle.every((shown) => !("number" in shown)));
});

test("zero, negative and save numbers", () => {
  const filled = (value: Roll) => describeFront(spell({ rolls: [value] }), WIZARD).rolls[0];
  assert.equal(filled({ kind: "attack", formula: ["STR", 1] }).number, "0");
  assert.equal(filled({ kind: "attack", formula: ["STR", -4] }).number, "−5");
  assert.equal(filled({ kind: "attack", formula: [12] }).number, "12");
  assert.deepEqual(filled({ kind: "save", ability: "WIS", onSuccess: "none", formula: [8, "PROF", "SPELL"] }), {
    heading: "WIS save", before: "", dice: "DC", circle: true, after: "", number: "13", label: "8 + PROF + SPELL",
  });
});

test("labels say when a weapon's number leaves out PROF", () => {
  const attack = (card: ReturnType<typeof weapon>, ...formula: Term[]) =>
    describeFront({ ...card, rolls: [{ kind: "attack", formula }] } as typeof card, WIZARD).rolls[0];
  const longsword = weapon();
  const shortbow = weapon({ id: "shortbow" });
  assert.equal(attack(longsword, "STR", "PROF").label, "STR, not proficient");
  assert.equal(attack(longsword, "FINESSE", "PROF").label, "higher STR/DEX, not proficient");
  assert.equal(attack(longsword, "PROF").label, "not proficient");
  assert.equal(attack(longsword, "STR", "PROF", 1).label, "STR + 1, not proficient");
  assert.equal(attack(longsword, "STR").label, "STR");
  assert.equal(attack(shortbow, "DEX", "PROF").label, "DEX + PROF");
  assert.equal(describeFront(spell(), WIZARD).rolls[0].label, "SPELL + PROF");
  assert.equal(describeFront(longsword).rolls[0].label, "STR + PROF", "a blank deck is unchanged");
  assert.deepEqual(describeFront(longsword, WIZARD).rolls.map((shown) => shown.label), ["STR, not proficient", "STR"]);
});

// Magic items

test("a number set by the item prints without a circle, in every deck", () => {
  const fixed = (value: Roll, make: (rolls: Roll[]) => Parameters<typeof describeFront>[0] = (rolls) => magicItem({ rolls })) => {
    const [blank, filled] = [describeFront(make([value])).rolls[0], describeFront(make([value]), WIZARD).rolls[0]];
    assert.deepEqual(filled, blank);
    return blank;
  };
  const shown = { before: "", circle: false, after: "", label: "set by the item" };
  assert.deepEqual(fixed({ kind: "save", ability: "DEX", onSuccess: "half", formula: [15] }), { heading: "DEX save", ...shown, dice: "DC 15" });
  assert.deepEqual(fixed({ kind: "attack", formula: [7] }), { heading: "To hit", ...shown, dice: "d20 + 7" });
  assert.deepEqual(fixed({ kind: "heal", dice: "2d4", formula: [2] }), { heading: "Healing", ...shown, dice: "2d4 + 2" });
  assert.equal(fixed({ kind: "damage", dice: "1d6", damageType: "cold", formula: [-1] }).dice, "1d6 − 1");
  assert.equal(fixed({ kind: "attack", formula: [3, -3] }).dice, "d20 + 0");
  assert.deepEqual(fixed({ kind: "heal", dice: "1d4", formula: [1], count: 3, countLabel: "sips" }),
    { heading: "Healing", ...shown, before: "3 sips,", dice: "1d4 + 1", after: "each" });
  assert.equal(fixed({ kind: "auto", dice: "1d4 + 1", damageType: "force" }).label, "always hits");
});

test("a circle stays when the number depends on the character, or the card isn't a magic item", () => {
  const save: Roll = { kind: "save", ability: "DEX", onSuccess: "half", formula: [8, "PROF", "SPELL"] };
  const card = magicItem({ rolls: [save] });
  assert.deepEqual(describeFront(card).rolls[0], { heading: "DEX save", before: "", dice: "DC", circle: true, after: "", label: "8 + PROF + SPELL" });
  assert.equal(describeFront(card, WIZARD).rolls[0].number, "13");
  assert.equal(describeFront(weapon({ rolls: [{ kind: "attack", formula: [7] }] })).rolls[0].circle, true);
});

test("a magic item's title bar, badge, type line, look and footer", () => {
  const front = (changes: Parameters<typeof magicItem>[0]) => describeFront(magicItem(changes));
  assert.equal(front({}).artLabel, "Magic item");
  assert.deepEqual(front({}).look, { bar: "magic-item", typeIcon: "magic-item", kind: "active", bannerIcon: "action" });
  assert.deepEqual([front({}).badges, front({ attunement: true }).badges, front({ attunement: "a bard" }).badges], [[], ["Attunement"], ["Attunement"]]);
  assert.equal(front({ category: "wondrous item", rarity: "very rare" }).typeLine, "Wondrous item, very rare");
  assert.equal(front({ range: "150 ft", charges: { max: 7, regain: null } }).footer, "150 ft, 7 charges");
  assert.equal(front({ range: "Self", duration: "1 hour", singleUse: true }).footer, "Self, 1 hour, one use");
  assert.equal(front({ singleUse: true }).footer, "One use");
  assert.equal(front({ charges: { max: 1, regain: null } }).footer, "1 charge");
  assert.equal(front({ singleUse: false }).footer, "");
});

test("a magic weapon prints its base weapon's rules and its own bonus", () => {
  const base = weapon() as Weapon;
  const sword = magicItem({
    category: "weapon", baseWeapon: "longsword", base,
    rolls: [{ kind: "attack", formula: ["STR", "PROF", 1] }, { kind: "damage", dice: "1d8", damageType: "slashing", formula: ["STR", 1] }],
  });
  const blank = describeFront(sword);
  assert.deepEqual(blank.rolls.map((shown) => shown.label), ["STR + PROF + 1", "STR + 1"]);
  assert.deepEqual(blank.text, ["A plain ring.", "Versatile.", "Two hands: roll 1d10 instead."]);
  assert.equal(blank.footer, "Melee, 5 ft");
  assert.equal(describeFront({ ...sword, charges: { max: 3, regain: null } } as typeof sword).footer, "Melee, 5 ft, 3 charges");
  const strong = { ...WIZARD, modifiers: { STR: 3 } };
  assert.deepEqual(describeFront(sword, { ...strong, proficientWeapons: ["longsword"] }).rolls.map((shown) => shown.number), ["6", "4"]);
  const untrained = describeFront(sword, strong).rolls;
  assert.deepEqual(untrained.map((shown) => [shown.number, shown.label]), [["4", "STR + 1, not proficient"], ["4", "STR + 1"]]);
  assert.throws(() => describeFront(magicItem({ category: "weapon", baseWeapon: "longsword" })), /longsword/);
});

// Feats

test("a feat's title bar, type line, look, footer and words for no rolls", () => {
  const front = (changes: Parameters<typeof feat>[0]) => describeFront(feat(changes));
  const always = front({});
  assert.deepEqual([always.artLabel, always.badges, always.footer], ["Feat", [], ""]);
  assert.deepEqual(always.look, { bar: "feat", typeIcon: "feat", kind: "passive", bannerIcon: "passive" });
  assert.deepEqual((["origin", "general", "fighting style", "epic boon"] as const).map((category) => front({ category }).typeLine),
    ["Origin feat", "General feat", "Fighting style feat", "Epic boon feat"]);
  assert.equal(front({ range: "60 ft", uses: "Once, back on Initiative or a rest" }).footer, "60 ft, once, back on Initiative or a rest");
  assert.equal(front({ uses: "Once per turn" }).footer, "Once per turn");
  assert.equal(front({ range: "60 ft" }).footer, "60 ft");
  assert.equal(always.noRolls, "No roll of its own");
  for (const card of [weapon(), spell(), magicItem()]) assert.equal(describeFront(card).noRolls, "No roll needed");
});

test("named rolls, and numbers set by the feat", () => {
  const shown = (value: FeatRoll, character?: Character) => describeFront(feat({ rolls: [value] }), character).rolls[0];
  const plain = { before: "", after: "" };
  const initiative: FeatRoll = { kind: "named", heading: "Initiative", dice: "1d20", formula: ["DEX", "PROF"] };
  assert.deepEqual(shown(initiative), { heading: "Initiative", ...plain, dice: "d20", circle: true, label: "DEX + PROF" });
  assert.deepEqual(shown(initiative, { modifiers: { DEX: 2 }, proficiency: 2 }), { ...shown(initiative), number: "4" });
  const dice = (value: string) => shown({ kind: "named", heading: "Luck", dice: value });
  assert.deepEqual(dice("2d4"), { heading: "Luck", ...plain, dice: "2d4", circle: false, label: "just the dice" });
  assert.equal(dice("1d20 + 2").dice, "d20 + 2");
  for (const [value, printed] of [
    [{ kind: "named", heading: "Luck", dice: "1d6", formula: [2] }, "1d6 + 2"],
    [{ kind: "attack", formula: [7] }, "d20 + 7"],
    [{ kind: "save", ability: "DEX", onSuccess: "none", formula: [15] }, "DC 15"],
    [{ kind: "heal", dice: "2d4", formula: [2] }, "2d4 + 2"],
    [{ kind: "damage", dice: "1d6", damageType: "cold", formula: [-1] }, "1d6 − 1"],
  ] as [FeatRoll, string][]) {
    const blank = shown(value);
    assert.deepEqual([blank.dice, blank.circle, blank.label], [printed, false, "set by the feat"]);
    assert.deepEqual(shown(value, WIZARD), blank);
  }
  assert.equal(shown({ kind: "damage", dice: "1d6", damageType: "cold" }).label, "no bonus");
});

test("a class feature's type line, look, text, footer and words for no rolls", () => {
  const front = (changes: Parameters<typeof classFeature>[0]) => describeFront(classFeature(changes));
  const always = front({ actionType: null, abilityKind: "passive" });
  assert.deepEqual([always.artLabel, always.badges, always.footer], ["Class feature", [], ""]);
  assert.deepEqual(always.look, { bar: "class-feature", typeIcon: "class-feature", kind: "passive", bannerIcon: "passive" });
  assert.equal(always.noRolls, "No roll of its own");
  assert.equal(front({ class: "barbarian", level: 1 }).typeLine, "Level 1 Barbarian");
  assert.equal(front({ level: 5 }).typeLine, "Level 5 Rogue");
  assert.equal(front({ class: "fighter", level: 3, subclass: "Champion" }).typeLine, "Level 3 Fighter, Champion");
  assert.deepEqual(front({}).text, ["You act quickly."]);
  assert.deepEqual(front({ scaling: "More at 5.", tip: "Hide often." }).text, ["You act quickly.", "By level: More at 5.", "Tip: Hide often."]);
  const save = front({ scaling: "More at 5.", rolls: [{ kind: "save", ability: "DEX", onSuccess: "half", formula: [8, "PROF", "DEX"] }] });
  assert.deepEqual(save.text, ["You act quickly.", "On a success: half damage.", "By level: More at 5."]);
  assert.equal(front({ range: "60 ft", uses: "uses equal to CHA modifier, min 1, per Long Rest" }).footer,
    "60 ft, uses equal to CHA modifier, min 1, per Long Rest");
  assert.equal(front({ uses: "Once per turn" }).footer, "Once per turn");
  assert.equal(describeFront(feat()).artLabel, "Feat");
  assert.equal(describeFront(feat({ tip: "Hi." })).text.length, 2);
  for (const card of [weapon(), spell(), magicItem()]) assert.equal(describeFront(card).noRolls, "No roll needed");
});

test("numbers set by a class feature", () => {
  const shown = (value: FeatRoll) => describeFront(classFeature({ rolls: [value] })).rolls[0];
  const fixed = shown({ kind: "heal", dice: "1d4", formula: [3] });
  assert.deepEqual([fixed.dice, fixed.circle, fixed.label], ["1d4 + 3", false, "set by the feature"]);
  assert.equal(describeFront(feat({ rolls: [{ kind: "heal", dice: "1d4", formula: [3] }] })).rolls[0].label, "set by the feat");
  assert.equal(describeFront(magicItem({ rolls: [{ kind: "heal", dice: "1d4", formula: [3] }] })).rolls[0].label, "set by the item");
});

test("LEVEL is labelled with the card's class, and a filled deck changes only circles", () => {
  const healing: FeatRoll = { kind: "heal", dice: "1d10", formula: ["LEVEL"] };
  const fighter = classFeature({ class: "fighter", rolls: [healing], uses: "2 uses", scaling: "More uses later." });
  assert.equal(describeFront(fighter).rolls[0].label, "FIGHTER LEVEL");
  const monk = classFeature({ class: "monk", rolls: [{ kind: "named", heading: "Focus", dice: "1d6", formula: ["WIS", "LEVEL"] }] });
  assert.equal(describeFront(monk).rolls[0].label, "WIS + MONK LEVEL");
  const blank = describeFront(fighter);
  const filled = describeFront(fighter, { classLevels: { fighter: 3, rogue: 2 } });
  assert.deepEqual(filled.rolls[0], { ...blank.rolls[0], number: "3" });
  assert.deepEqual({ ...filled, rolls: [] }, { ...blank, rolls: [] }, "dice, uses and By level stay the same");
});
