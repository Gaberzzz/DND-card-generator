// Turns a card into the words on its back. How they look is in src/templates.

import type { Card, Spell } from "./schema.ts";
import { barKey } from "./templates/frame.ts";
import type { BarKey } from "./templates/frame.ts";

export type BackPart = { heading?: string; text: string };
/** `bar` is the title bar colour, the same as the front's. */
export type Back = { name: string; parts: BackPart[]; id: string; bar: BarKey };

function components({ v, s, m }: Spell["components"]): string {
  const words = [v && "verbal", s && "somatic", m !== null && `material (${m})`].filter(Boolean);
  return `Components: ${words.join(", ") || "none"}`;
}

export function describeBack(card: Card): Back {
  const parts: BackPart[] = [{ text: card.rules }];
  if (card.type === "spell") {
    if (card.scaling !== undefined) parts.push({ heading: "At higher levels", text: card.scaling });
    parts.push({ text: components(card.components) });
  } else if (card.mastery) {
    parts.push({ heading: "Only if you have Weapon Mastery", text: `${card.mastery.name}: ${card.mastery.text}` });
  }
  return { name: card.name, parts, id: card.id, bar: barKey(card) };
}
