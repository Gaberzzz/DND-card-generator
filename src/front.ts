// Turns a card into the words on its front. How they look is in src/templates.

import type { IconName } from "./icons.ts";
import { resolveFormula } from "./resolve.ts";
import type { Card, Character, Roll, Term } from "./schema.ts";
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
  /** One line for a weapon. A spell has its level on a line above. */
  action: string[];
  badges: string[];
  /** Shown when there is no picture. */
  artLabel: string;
  typeLine: string;
  rolls: RollDisplay[];
  text: string[];
  footer: string;
  /** How the card looks: its title bar colour and icons. It holds no printed words. */
  look: { bar: BarKey; typeIcon: IconName; actionIcon?: IconName };
};

const ACTIONS = { action: "action", bonus: "bonus action", reaction: "reaction" };

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

export const artLabel = (type: Card["type"]) => capital(type);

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

function describeRoll(roll: Roll): RollDisplay {
  const plain = { before: "", after: "" };
  if (roll.kind === "attack") {
    return { heading: "To hit", ...plain, dice: "d20", circle: true, label: formulaLabel(roll.formula) };
  }
  if (roll.kind === "save") {
    return { heading: `${roll.ability} save`, ...plain, dice: "DC", circle: true, label: formulaLabel(roll.formula) };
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

/** A roll with its circle filled in for a character. A label leaves out PROF if it doesn't count, and says so. */
function fillRoll(card: Card, roll: Roll, character: Character): RollDisplay {
  const shown = describeRoll(roll);
  if (roll.kind === "auto" || roll.formula === undefined) return shown;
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
  if (card.type === "weapon") {
    if (card.properties.length > 0) lines.push(`${capital(card.properties.join(", "))}.`);
    if (card.altDamage) lines.push(`${card.altDamage.label}: roll ${card.altDamage.dice} instead.`);
  }
  if (card.tip !== undefined) lines.push(`Tip: ${card.tip}`);
  return lines;
}

function footer(card: Card): string {
  if (card.type === "spell") {
    const [range, ...rest] = [card.range, card.area, card.duration].filter((part) => part !== undefined);
    return [range, ...rest.map(lower)].join(", ");
  }
  const { normal, long } = card.range;
  if (long === null) return `Melee, ${normal} ft`;
  return `${card.properties.includes("thrown") ? "Thrown" : "Ranged"}, ${normal}/${long} ft`;
}

function action(card: Card): string[] {
  if (card.type === "weapon") return [capital(ACTIONS[card.actionType])];
  return [
    card.level === 0 ? "Cantrip," : `Level ${card.level},`,
    card.actionType ? ACTIONS[card.actionType] : lower(card.castingTime),
  ];
}

/** With a character, circles are filled in for it. */
export function describeFront(card: Card, character?: Character): Front {
  const badges: string[] = [];
  if (card.type === "spell" && card.concentration) badges.push("Concentration");
  if (card.type === "spell" && card.ritual) badges.push("Ritual");
  return {
    name: card.name,
    action: action(card),
    badges,
    artLabel: artLabel(card.type),
    typeLine: card.typeLine,
    rolls: card.rolls.map((roll) => (character ? fillRoll(card, roll, character) : describeRoll(roll))),
    text: textLines(card),
    footer: footer(card),
    look: {
      bar: barKey(card),
      typeIcon: card.type === "weapon" ? "weapon" : card.school,
      ...(card.actionType ? { actionIcon: card.actionType } : {}),
    },
  };
}
