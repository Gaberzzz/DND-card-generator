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
  /** One line for a weapon, magic item or feat. A spell has its level on a line above. */
  action: string[];
  badges: string[];
  /** Shown when there is no picture. */
  artLabel: string;
  typeLine: string;
  rolls: RollDisplay[];
  /** Shown when there are no rolls. */
  noRolls: string;
  text: string[];
  footer: string;
  /** How the card looks: its title bar colour and icons. It holds no printed words. */
  look: { bar: BarKey; typeIcon: IconName; actionIcon?: IconName };
};

const ACTIONS = { action: "action", bonus: "bonus action", reaction: "reaction" };

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export const artLabel = (type: Card["type"]) => (type === "magic-item" ? "Magic item" : capital(type));

function formulaLabel(formula: Term[]): string {
  return formula
    .map((term, i) => {
      const negative = typeof term === "number" && term < 0;
      const words = term === "FINESSE" ? "higher STR/DEX" : negative ? String(-term) : String(term);
      if (i === 0) return negative ? `−${words}` : words;
      return `${negative ? "−" : "+"} ${words}`;
    })
    .join(" ");
}

function describeRoll(roll: FeatRoll): RollDisplay {
  const plain = { before: "", after: "" };
  if (roll.kind === "attack") {
    return { heading: "To hit", ...plain, dice: "d20", circle: true, label: formulaLabel(roll.formula) };
  }
  if (roll.kind === "save") {
    return { heading: `${roll.ability} save`, ...plain, dice: "DC", circle: true, label: formulaLabel(roll.formula) };
  }
  if (roll.kind === "named") {
    const dice = roll.dice.replace(/^1d20/, "d20");
    return { heading: roll.heading, ...plain, dice, circle: roll.formula !== undefined, label: roll.formula ? formulaLabel(roll.formula) : "just the dice" };
  }
  const formula = roll.kind === "auto" ? undefined : roll.formula;
  return {
    heading: roll.kind === "heal" ? "Healing" : `${capital(roll.damageType)} damage`,
    before: roll.count === undefined ? "" : `${roll.count} ${roll.countLabel},`,
    dice: roll.dice,
    circle: formula !== undefined,
    after: roll.count === undefined ? "" : "each",
    label: formula ? formulaLabel(formula) : roll.kind === "auto" ? "always hits" : "no bonus",
  };
}

/** The minus sign is U+2212, as in labels. */
const signed = (value: number) => (value < 0 ? `−${-value}` : String(value));

/** A roll as it prints in a blank deck. A magic item's or feat's own number is printed, because there is nothing to work out. */
function blankRoll(card: Card, roll: FeatRoll): RollDisplay {
  const shown = describeRoll(roll);
  if ((card.type !== "magic-item" && card.type !== "feat") || roll.kind === "auto" || roll.formula === undefined || !isFixed(roll.formula)) return shown;
  const total = roll.formula.reduce<number>((sum, term) => sum + Number(term), 0);
  const number = roll.kind === "save" ? signed(total) : `${total < 0 ? "−" : "+"} ${Math.abs(total)}`;
  return { ...shown, dice: `${shown.dice} ${number}`, circle: false, label: card.type === "feat" ? "set by the feat" : "set by the item" };
}

/** A roll with its circle filled in for a character. A label leaves out PROF if it doesn't count, and says so. */
function fillRoll(card: Card, roll: FeatRoll, character: Character): RollDisplay {
  const shown = blankRoll(card, roll);
  if (!shown.circle || roll.kind === "auto" || roll.formula === undefined) return shown;
  const { value, proficient } = resolveFormula(card, roll.formula, character);
  const { label, ...rest } = shown;
  if (proficient) return { ...rest, number: signed(value), label };
  const without = roll.formula.filter((term) => term !== "PROF");
  return { ...rest, number: signed(value), label: without.length > 0 ? `${formulaLabel(without)}, not proficient` : "not proficient" };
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
  if (card.type === "feat") return inOneLine(card.range, card.uses);
  const base = weaponOf(card);
  const uses = card.charges ? countCharges(card.charges.max) : card.singleUse ? "One use" : undefined;
  return inOneLine(base ? weaponRange(base) : card.range, card.duration, uses);
}

function action(card: Card): string[] {
  if (card.type === "weapon") return [capital(ACTIONS[card.actionType])];
  if (card.type === "magic-item" || card.type === "feat") {
    // A feat that runs out isn't always on.
    const passive = card.type === "feat" && card.uses !== undefined ? "No action" : "Always on";
    return [card.actionType ? capital(ACTIONS[card.actionType]) : card.activationTime ?? passive];
  }
  return [
    card.level === 0 ? "Cantrip," : `Level ${card.level},`,
    card.actionType ? ACTIONS[card.actionType] : lower(card.castingTime),
  ];
}

function typeLine(card: Card): string {
  if (card.type === "magic-item") return `${capital(card.category)}, ${card.rarity}`;
  return card.type === "feat" ? `${capital(card.category)} feat` : card.typeLine;
}

/** With a character, circles are filled in for it. */
export function describeFront(card: Card, character?: Character): Front {
  const badges: string[] = [];
  if (card.type === "spell" && card.concentration) badges.push("Concentration");
  if (card.type === "spell" && card.ritual) badges.push("Ritual");
  if (card.type === "magic-item" && card.attunement !== false) badges.push("Attunement");
  return {
    name: card.name,
    action: action(card),
    badges,
    artLabel: artLabel(card.type),
    typeLine: typeLine(card),
    rolls: card.rolls.map((roll) => (character ? fillRoll(card, roll, character) : blankRoll(card, roll))),
    // A feat such as Archery changes another card's roll, so a roll is needed.
    noRolls: card.type === "feat" ? "No roll of its own" : "No roll needed",
    text: textLines(card),
    footer: footer(card),
    look: {
      bar: barKey(card),
      typeIcon: card.type === "spell" ? card.school : card.type,
      ...(card.actionType ? { actionIcon: card.actionType } : {}),
    },
  };
}
