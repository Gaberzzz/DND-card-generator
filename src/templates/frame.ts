// The decoration around a card's text, drawn in millimetres from the card's top left corner. Nothing here
// holds information, and nothing is placed where text can be: only in the band between the border and the
// 5 mm text margin, and in the 1 mm gaps between zones.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CARD } from "../impose.ts";
import type { Card, Spell } from "../schema.ts";

export const BORDER = 3;
export const BORDER_COLOUR = "#3A2A1C";
export const PARCHMENT = "#F6ECD4";
export const GOLD = "#B08D3C";
export const INK = "#2B2118";
export const WHITE = "#FFFFFF";

/** Title bar colours: steel for weapons, midnight blue for magic items, dark wine for feats, deep indigo for class
 * features, and one for each school of magic. */
export const BAR_COLOURS = {
  weapon: "#4F5B66",
  "magic-item": "#1F2A44",
  feat: "#4A0F2A",
  "class-feature": "#28104A",
  abjuration: "#2F5D8A",
  conjuration: "#7A5C14",
  divination: "#3F6672",
  enchantment: "#9A3F6B",
  evocation: "#A3341F",
  illusion: "#6A4A94",
  necromancy: "#3F5B3A",
  transmutation: "#7A4A22",
} as const satisfies Record<Exclude<Card["type"], "spell"> | Spell["school"], string>;

/** Made by scripts/make-texture.ts. */
export const TEXTURE_FILE = fileURLToPath(new URL("../../assets/frame/texture.png", import.meta.url));

/** The texture as a data URL. A missing or broken file stops the run, because cards would silently look different. */
export function loadTexture(path = TEXTURE_FILE): string {
  let data: Buffer;
  try {
    data = readFileSync(path);
  } catch {
    throw new Error(`${path}: not found. Run node scripts/make-texture.ts, then try again.`);
  }
  if (data.toString("latin1", 0, 8) !== "\x89PNG\r\n\x1a\n") throw new Error(`${path}: isn't a PNG picture. Run node scripts/make-texture.ts, then try again.`);
  return `data:image/png;base64,${data.toString("base64")}`;
}

export type BarKey = keyof typeof BAR_COLOURS;

export const barKey = (card: Card): BarKey => (card.type === "spell" ? card.school : card.type);

/** The gold rule's line is centred this far in from each edge. */
export const RULE_INSET = 4;
const RULE_WIDTH = 0.3;
const SEPARATOR_WIDTH = 0.15;
const OUTLINE_WIDTH = 0.2;
/** The bottom of the title bar zone. */
const BAR_BOTTOM = 10;
/** Front separators sit in the gaps above the rolls, the text and the footer. Backs have only the last. */
export const SEPARATORS = { front: [44.5, 61.5, 78.5], back: [78.5] } as const;
/** The art zone, which the over layer outlines. */
export const ART = { x: 5, y: 11, width: 53, height: 22 };
/** Each leaf stays inside the square from this far in to `LEAF.to` from both edges of its corner. */
export const LEAF = { from: 3.35, to: 4.45 };

/** One leaf for the top left corner, pointing into the card. Its control points are inside its square. */
const leaf = (() => {
  const { from: a, to: b } = LEAF;
  const bend = a + 0.2 * (b - a);
  return `M${a} ${a}Q${b} ${bend} ${b} ${b}Q${bend} ${b} ${a} ${a}Z`;
})();

/** The top left leaf, mirrored into each corner. */
function leaves(): string {
  const { width, height } = CARD;
  const mirrors = ["", `matrix(-1 0 0 1 ${width} 0)`, `matrix(1 0 0 -1 0 ${height})`, `matrix(-1 0 0 -1 ${width} ${height})`];
  return mirrors
    .map((mirror) => `<path d="${leaf}" fill="${GOLD}" stroke="none"${mirror ? ` transform="${mirror}"` : ""}/>`)
    .join("");
}

const line = (y: number, width: number) =>
  `<path d="M${RULE_INSET} ${y}H${CARD.width - RULE_INSET}" fill="none" stroke="${GOLD}" stroke-width="${width}"/>`;

/**
 * `under` goes between the border and the text, and `over` on top of the text, so the art outline also shows
 * over a picture.
 */
export function drawFrame(side: "front" | "back", bar: BarKey): { under: string; over: string } {
  const { width, height } = CARD;
  const inside = { width: width - 2 * RULE_INSET, height: height - 2 * RULE_INSET };
  const under = [
    `<rect x="${BORDER}" y="${BORDER}" width="${width - 2 * BORDER}" height="${height - 2 * BORDER}" fill="${PARCHMENT}"/>`,
    `<rect x="${RULE_INSET}" y="${RULE_INSET}" width="${inside.width}" height="${BAR_BOTTOM - RULE_INSET}" fill="${BAR_COLOURS[bar]}"/>`,
    `<rect x="${RULE_INSET}" y="${RULE_INSET}" width="${inside.width}" height="${inside.height}" fill="none" stroke="${GOLD}" stroke-width="${RULE_WIDTH}"/>`,
    ...SEPARATORS[side].map((y) => line(y, SEPARATOR_WIDTH)),
    leaves(),
  ].join("");
  const over = side === "front"
    ? `<rect x="${ART.x}" y="${ART.y}" width="${ART.width}" height="${ART.height}" fill="none" stroke="${GOLD}" stroke-width="${OUTLINE_WIDTH}"/>`
    : "";
  return { under, over };
}
