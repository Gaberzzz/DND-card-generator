// Turns a card into the words on its back. How they look is in src/templates.

import { countCharges } from "./front.ts";
import { weaponOf } from "./resolve.ts";
import type { Card, MagicItem, Spell } from "./schema.ts";
import { barKey } from "./templates/frame.ts";
import type { BarKey } from "./templates/frame.ts";

export type BackPart = { heading?: string; text: string };
/** `bar` is the title bar colour, the same as the front's. */
export type Back = { name: string; parts: BackPart[]; id: string; bar: BarKey };

function components({ v, s, m }: Spell["components"]): string {
  const words = [v && "verbal", s && "somatic", m !== null && `material (${m})`].filter(Boolean);
  return `Components: ${words.join(", ") || "none"}`;
}

function itemParts({ attunement, charges }: MagicItem): BackPart[] {
  const parts: BackPart[] = [];
  if (attunement !== false) {
    parts.push({ heading: "Needs attunement", text: attunement === true ? "Any character can attune to it." : `By ${attunement}.` });
  }
  if (charges) parts.push({ heading: countCharges(charges.max), text: charges.regain ?? "They don't come back." });
  return parts;
}

export function describeBack(card: Card): Back {
  const parts: BackPart[] = [{ text: card.rules }];
  if (card.type === "spell") {
    if (card.scaling !== undefined) parts.push({ heading: "At higher levels", text: card.scaling });
    parts.push({ text: components(card.components) });
  }
  if (card.type === "magic-item") parts.push(...itemParts(card));
  if (card.type === "feat" && card.prerequisite !== null) parts.push({ heading: "Prerequisite", text: card.prerequisite });
  if (card.type === "class-feature" && card.scaling !== undefined) parts.push({ heading: "By level", text: card.scaling });
  const mastery = weaponOf(card)?.mastery;
  if (mastery) parts.push({ heading: "Only if you have Weapon Mastery", text: `${mastery.name}: ${mastery.text}` });
  return { name: card.name, parts, id: card.id, bar: barKey(card) };
}
