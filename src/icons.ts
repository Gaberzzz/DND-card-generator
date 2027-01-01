// The card icons, one original SVG drawing each in assets/icons/. They are read and checked once, and drawn
// inline, so every card holds its own shapes. The rules for the files are in
// specs/006-high-fantasy-style/contracts/icons.md.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const ICON_NAMES = [
  "weapon", "magic-item", "feat", "class-feature",
  "abjuration", "conjuration", "divination", "enchantment", "evocation", "illusion", "necromancy", "transmutation",
  "action", "bonus", "reaction", "trigger", "passive",
  "concentration", "ritual", "attunement",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

const SHAPES = new Set(["g", "path", "circle", "ellipse", "rect", "polygon", "polyline", "line"]);
const ATTRIBUTES = new Set([
  "d", "cx", "cy", "r", "rx", "ry", "x", "y", "width", "height", "points", "x1", "y1", "x2", "y2",
  "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill-rule", "clip-rule", "transform",
]);
const COLOURS = new Set(["currentColor", "none"]);

export const ICON_FOLDER = fileURLToPath(new URL("../assets/icons/", import.meta.url));

/** The reason an icon file breaks the rules, or its shapes. */
function checkIcon(text: string): { shapes: string } | { reason: string } {
  const root = /^\s*(?:<\?xml[^>]*\?>\s*)?<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/.exec(text);
  if (!root) return { reason: "it isn't one <svg> element" };
  const [, rootAttributes, shapes] = root;
  if (!/\sviewBox="0 0 24 24"/.test(rootAttributes)) return { reason: 'the view box must be "0 0 24 24"' };
  for (const [, attribute, value] of rootAttributes.matchAll(/([^\s=/]+)\s*=\s*"([^"]*)"/g)) {
    if (!["xmlns", "viewBox", "width", "height", "fill"].includes(attribute)) {
      return { reason: `the ${attribute} attribute isn't allowed on <svg>` };
    }
    if (attribute === "fill" && !COLOURS.has(value)) return { reason: `fill="${value}" isn't allowed; use currentColor or none` };
  }
  if (/<!|<\?/.test(shapes)) return { reason: "it has a comment, declaration or processing instruction" };
  for (const [, closing, name, attributes] of shapes.matchAll(/<(\/?)([^\s/>]+)([^>]*)>/g)) {
    if (!SHAPES.has(name)) return { reason: `<${name}> isn't allowed, only shapes` };
    if (closing) continue;
    for (const [, attribute, value] of attributes.matchAll(/([^\s=/]+)\s*=\s*"([^"]*)"/g)) {
      if (!ATTRIBUTES.has(attribute)) return { reason: `the ${attribute} attribute isn't allowed` };
      if ((attribute === "fill" || attribute === "stroke") && !COLOURS.has(value)) {
        return { reason: `${attribute}="${value}" isn't allowed; use currentColor or none` };
      }
    }
  }
  if (/[^\s]/.test(shapes.replace(/<[^>]*>/g, ""))) return { reason: "it has text, which isn't allowed" };
  return { shapes: shapes.trim() };
}

/** Reads and checks every icon in `folder`. Throws on the first one that breaks the rules. */
export function loadIcons(folder = ICON_FOLDER): Record<IconName, string> {
  const icons = {} as Record<IconName, string>;
  for (const name of ICON_NAMES) {
    const path = `assets/icons/${name}.svg`;
    let text: string;
    try {
      text = readFileSync(`${folder}/${name}.svg`, "utf8");
    } catch {
      throw new Error(`${path}: not found. Fix the icon, then try again.`);
    }
    const checked = checkIcon(text);
    if ("reason" in checked) throw new Error(`${path}: ${checked.reason}. Fix the icon, then try again.`);
    icons[name] = checked.shapes;
  }
  return icons;
}

let loaded: Record<IconName, string> | undefined;

/** The project's icons, read the first time they are needed. */
export const icons = () => (loaded ??= loadIcons());

/** An icon drawn inline, in the colour of the text around it. */
export const drawIcon = (name: IconName, className: string) =>
  `<svg class="icon ${className}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${icons()[name]}</svg>`;
