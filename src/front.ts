// Turns a card into the words on its front. How they look is in src/templates.

import type { IconName } from "./icons.ts";
import { resolveFormula, weaponOf } from "./resolve.ts";
import { isFixed } from "./schema.ts";
import type { Card, Character, FeatRoll, Term, Weapon } from "./schema.ts";
import { barKey } from "./templates/frame.ts";
import type { BarKey } from "./templates/frame.ts";

export type RollDisplay = {
  heading: string;
  /** The count and its label, such as "3 darts,". Empty without a count. */
  before: string;
  /** Dice, or "DC". */
  dice: string;
  /** A circle has a "+" before it, except after "DC". */
  circle: boolean;
  after: string;
  /** What a filled deck prints in the circle, such as "13" or "−1". Left out of a blank deck. */
  number?: string;
  label: string;
};

export type Front = {
  name: string;
  /** When the card can be used: its action, how long it takes, or that it is triggered or passive. */
  banner: { words: string; condition?: string };
  badges: string[];
  /** Shown when there is no picture. */
  artLabel: string;
  typeLine: string;
  rolls: RollDisplay[];
  /** Shown when there are no rolls. */
  noRolls: string;
  text: string[];
  footer: string;
  /** How the card looks: its title bar colour, its banner's style and its icons. It holds no printed words. */
  look: { bar: BarKey; typeIcon: IconName; kind: AbilityKind; bannerIcon?: IconName };
};

/** Active abilities are used on purpose, triggered ones when something happens, and passive ones work by themselves. */
export type AbilityKind = "active" | "triggered" | "passive";

const ACTIONS = { action: "Action", bonus: "Bonus action", reaction: "Reaction" };

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export const artLabel = (type: Card["type"]) =>
  type === "magic-item" ? "Magic item" : type === "class-feature" ? "Class feature" : capital(type);

/** Feats and class features share the rules for fixed numbers and "No roll of its own". */
const featLike = (card: Card) => card.type === "feat" || card.type === "class-feature";
const SET_BY = { "magic-item": "set by the item", feat: "set by the feat", "class-feature": "set by the feature" } as const;

/** `LEVEL` is named by the card's class, such as "FIGHTER LEVEL". */
function formulaLabel(card: Card, formula: Term[]): string {
  return formula
    .map((term, i) => {
      const negative = typeof term === "number" && term < 0;
      const level = card.type === "class-feature" ? `${card.class.toUpperCase()} LEVEL` : "LEVEL";
      const words = term === "FINESSE" ? "higher STR/DEX" : term === "LEVEL" ? level : negative ? String(-term) : String(term);
      if (i === 0) return negative ? `−${words}` : words;
      return `${negative ? "−" : "+"} ${words}`;
    })
    .join(" ");
}

function describeRoll(card: Card, roll: FeatRoll): RollDisplay {
  const plain = { before: "", after: "" };
  if (roll.kind === "attack") {
    return { heading: "To hit", ...plain, dice: "d20", circle: true, label: formulaLabel(card, roll.formula) };
  }
  if (roll.kind === "save") {
    return { heading: `${roll.ability} save`, ...plain, dice: "DC", circle: true, label: formulaLabel(card, roll.formula) };
  }
  if (roll.kind === "named") {
    const dice = roll.dice.replace(/^1d20/, "d20");
    return { heading: roll.heading, ...plain, dice, circle: roll.formula !== undefined, label: roll.formula ? formulaLabel(card, roll.formula) : "just the dice" };
  }
  const formula = roll.kind === "auto" ? undefined : roll.formula;
  return {
    heading: roll.kind === "heal" ? "Healing" : `${capital(roll.damageType)} damage`,
    before: roll.count === undefined ? "" : `${roll.count} ${roll.countLabel},`,
    dice: roll.dice,
    circle: formula !== undefined,
    after: roll.count === undefined ? "" : "each",
    label: formula ? formulaLabel(card, formula) : roll.kind === "auto" ? "always hits" : "no bonus",
  };
}

/** The minus sign is U+2212, as in labels. */
const signed = (value: number) => (value < 0 ? `−${-value}` : String(value));

/** A roll as it prints in a blank deck. A magic item's or feat's own number is printed, because there is nothing to work out. */
function blankRoll(card: Card, roll: FeatRoll): RollDisplay {
  const shown = describeRoll(card, roll);
  if ((card.type !== "magic-item" && !featLike(card)) || roll.kind === "auto" || roll.formula === undefined || !isFixed(roll.formula)) return shown;
  const total = roll.formula.reduce<number>((sum, term) => sum + Number(term), 0);
  const number = roll.kind === "save" ? signed(total) : `${total < 0 ? "−" : "+"} ${Math.abs(total)}`;
  return { ...shown, dice: `${shown.dice} ${number}`, circle: false, label: SET_BY[card.type as keyof typeof SET_BY] };
}

/** A roll with its circle filled in for a character. A label leaves out PROF if it doesn't count, and says so. */
function fillRoll(card: Card, roll: FeatRoll, character: Character): RollDisplay {
  const shown = blankRoll(card, roll);
  if (!shown.circle || roll.kind === "auto" || roll.formula === undefined) return shown;
  const { value, proficient } = resolveFormula(card, roll.formula, character);
  const { label, ...rest } = shown;
  if (proficient) return { ...rest, number: signed(value), label };
  const without = roll.formula.filter((term) => term !== "PROF");
  return { ...rest, number: signed(value), label: without.length > 0 ? `${formulaLabel(card, without)}, not proficient` : "not proficient" };
}

function textLines(card: Card): string[] {
  const lines = [card.summary];
  for (const roll of card.rolls) {
    if (roll.kind === "save") lines.push(`On a success: ${roll.onSuccess === "half" ? "half damage" : "no effect"}.`);
  }
  const weapon = weaponOf(card);
  if (weapon) {
    if (weapon.properties.length > 0) lines.push(`${capital(weapon.properties.join(", "))}.`);
    if (weapon.altDamage) lines.push(`${weapon.altDamage.label}: roll ${weapon.altDamage.dice} instead.`);
  }
  if (card.type === "class-feature" && card.scaling !== undefined) lines.push(`By level: ${card.scaling}`);
  if (card.tip !== undefined) lines.push(`Tip: ${card.tip}`);
  return lines;
}

function weaponRange({ range: { normal, long }, properties }: Weapon): string {
  if (long === null) return `Melee, ${normal} ft`;
  return `${properties.includes("thrown") ? "Thrown" : "Ranged"}, ${normal}/${long} ft`;
}

/** The parts that a card has, with a capital only at the start. */
const inOneLine = (...parts: (string | undefined)[]) =>
  parts.filter((part) => part !== undefined).map((part, i) => (i === 0 ? part : lower(part))).join(", ");

export const countCharges = (max: number) => `${max} ${max === 1 ? "charge" : "charges"}`;

function footer(card: Card): string {
  if (card.type === "weapon") return weaponRange(card);
  if (card.type === "spell") return inOneLine(card.range, card.area, card.duration);
  if (card.type === "feat" || card.type === "class-feature") return inOneLine(card.range, card.uses);
  const base = weaponOf(card);
  const uses = card.charges ? countCharges(card.charges.max) : card.singleUse ? "One use" : undefined;
  return inOneLine(base ? weaponRange(base) : card.range, card.duration, uses);
}

/** The banner's words, style and icon. A longer time has no icon. */
function ability(card: Card): { words: string; kind: AbilityKind; icon?: IconName } {
  const { actionType } = card;
  if (actionType) return { words: ACTIONS[actionType], kind: actionType === "reaction" ? "triggered" : "active", icon: actionType };
  if (card.type === "spell") return { words: capital(card.castingTime), kind: "active" };
  if ("activationTime" in card && card.activationTime) return { words: capital(card.activationTime), kind: "active" };
  return "abilityKind" in card && card.abilityKind === "triggered"
    ? { words: "Trigger", kind: "triggered", icon: "trigger" }
    : { words: "Passive", kind: "passive", icon: "passive" };
}

function typeLine(card: Card): string {
  if (card.type === "magic-item") return `${capital(card.category)}, ${card.rarity}`;
  if (card.type === "class-feature") {
    return `Level ${card.level} ${capital(card.class)}${card.subclass === null ? "" : `, ${card.subclass}`}`;
  }
  return card.type === "feat" ? `${capital(card.category)} feat` : card.typeLine;
}

/** With a character, circles are filled in for it. */
export function describeFront(card: Card, character?: Character): Front {
  const badges: string[] = [];
  if (card.type === "spell" && card.concentration) badges.push("Concentration");
  if (card.type === "spell" && card.ritual) badges.push("Ritual");
  if (card.type === "magic-item" && card.attunement !== false) badges.push("Attunement");
  const { words, kind, icon } = ability(card);
  const condition = card.condition ?? (kind === "passive" ? "always on" : undefined);
  return {
    name: card.name,
    banner: { words, ...(condition === undefined ? {} : { condition }) },
    badges,
    artLabel: artLabel(card.type),
    typeLine: typeLine(card),
    rolls: card.rolls.map((roll) => (character ? fillRoll(card, roll, character) : blankRoll(card, roll))),
    // A feat such as Archery, or a class feature such as Improved Critical, changes another card's roll.
    noRolls: featLike(card) ? "No roll of its own" : "No roll needed",
    text: textLines(card),
    footer: footer(card),
    look: {
      bar: barKey(card),
      typeIcon: card.type === "spell" ? card.school : card.type,
      kind,
      ...(icon ? { bannerIcon: icon } : {}),
    },
  };
}
