// Checks made in the browser before printing. A function passed to page.evaluate must be self-contained,
// because only its own text reaches the browser.

import type { Page } from "playwright";
import { describeBack } from "./back.ts";
import { describeFront } from "./front.ts";
import { CARD } from "./impose.ts";
import type { DeckCard, Problem } from "./load.ts";
import type { Card } from "./schema.ts";

/** Millimetres to ignore, because Chromium rounds positions slightly. */
const TOLERANCE = 0.05;

/** How far a zone's text goes past its space, in millimetres. */
type Overflow = { file: string; zone: string; wide: number; tall: number };

function measureOverflow({ cardWidth, tolerance }: { cardWidth: number; tolerance: number }): Overflow[] {
  const found: Overflow[] = [];
  const seen = new Set<string>();
  for (const card of document.querySelectorAll<HTMLElement>(".card[data-file]")) {
    const file = card.dataset.file!;
    const side = `${card.dataset.side} ${file}`;
    if (seen.has(side)) continue;
    seen.add(side);
    const scale = card.getBoundingClientRect().width / cardWidth;
    for (const zone of card.querySelectorAll<HTMLElement>(".zone")) {
      const space = zone.getBoundingClientRect();
      let wide = 0;
      let tall = 0;
      for (const cell of zone.querySelectorAll<HTMLElement>(".cell")) {
        const box = cell.getBoundingClientRect();
        const content = document.createRange();
        content.selectNodeContents(cell);
        // The lines of text themselves, which can be wider than the cell that holds them. Boxes of
        // elements inside it are included too, so that circles count.
        const parts = [...content.getClientRects()];
        const left = Math.min(...parts.map((part) => part.left));
        const right = Math.max(...parts.map((part) => part.right));
        wide = Math.max(wide, right - Math.min(box.right, space.right), Math.max(box.left, space.left) - left);
        tall = Math.max(tall, box.height - space.height);
      }
      [wide, tall] = [wide / scale, tall / scale];
      if (wide > tolerance || tall > tolerance) found.push({ file, zone: zone.dataset.zone!, wide, tall });
    }
  }
  return found;
}

/** The fields that someone can shorten to make a zone's text fit. */
function fieldsIn(zone: string, card: Card): string[] {
  const has = (...fields: [string, unknown][]) => fields.filter(([, value]) => value !== undefined).map(([name]) => name);
  if (zone === "back title bar") return ["name"];
  if (zone === "back footer") return ["id"];
  if (zone === "back rules") {
    return card.type === "spell"
      ? has(["rules", true], ["scaling", card.scaling], ["components.m", card.components.m ?? undefined])
      : has(["rules", true], ["mastery", card.mastery]);
  }
  if (zone === "front title bar") return card.type === "spell" && !card.actionType ? ["name", "castingTime"] : ["name"];
  if (zone === "front type line") return ["typeLine"];
  if (zone === "front rolls") {
    return has(["dice", true], ["formula", true], ["countLabel", card.rolls.find((roll) => "count" in roll && roll.count)]);
  }
  if (zone === "front text") {
    return has(["summary", true], ["altDamage", card.type === "weapon" ? card.altDamage : undefined], ["tip", card.tip]);
  }
  return card.type === "spell" ? has(["range", true], ["area", card.area], ["duration", true]) : ["range"];
}

const either = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(", ")} or ${words.at(-1)}` : words[0];

/** Finds text that leaves its zone or runs into the text beside it. The cards must be on the page. */
async function findOverflow(page: Page, cards: DeckCard[]): Promise<Problem[]> {
  const found = await page.evaluate(measureOverflow, { cardWidth: CARD.width, tolerance: TOLERANCE });
  return found.map(({ file, zone, wide, tall }) => {
    const { card } = cards.find((entry) => entry.file === file)!;
    const sizes = ([[wide, "wide"], [tall, "tall"]] as const)
      .filter(([size]) => size > TOLERANCE)
      .map(([size, way]) => `${size.toFixed(1)} mm too ${way}`);
    return { file, field: zone, message: `${sizes.join(" and ")}. Shorten ${either(fieldsIn(zone, card))}.` };
  });
}

/** A picture's size in pixels, or nothing if the browser can't draw it. */
export async function measurePicture(page: Page, url: string): Promise<{ width: number; height: number } | null> {
  return page.evaluate(async (source) => {
    try {
      // Not image.decode(), because that accepts a file that was cut off part way.
      const picture = await createImageBitmap(await (await fetch(source)).blob());
      return { width: picture.width, height: picture.height };
    } catch {
      return null;
    }
  }, url);
}

const letters = new Intl.Segmenter("en", { granularity: "grapheme" });
/** Splits text into characters, keeping a letter and its accent together. */
const charactersIn = (text: string) => [...letters.segment(text)].map(({ segment }) => segment).filter((c) => /\S/u.test(c));

/** Finds characters that the browser would take from a font that isn't one of ours. Replaces the page's content. */
async function findMissingCharacters(page: Page, cards: DeckCard[], css: string, rulesBacks: boolean): Promise<Problem[]> {
  const used = cards.map(({ card, file }) => {
    const { name, ...front } = describeFront(card);
    const back = rulesBacks ? describeBack(card).parts : [];
    const rest = [...Object.values(front).flat(), ...back].flatMap((part) => (typeof part === "string" ? [part] : Object.values(part)));
    return { file, name: charactersIn(name), rest: charactersIn(rest.filter((part) => typeof part === "string").join(" ")) };
  });
  const all = {
    "Card Name": [...new Set(used.flatMap(({ name }) => name))],
    "Card Sans": [...new Set(used.flatMap(({ rest }) => rest))],
  };
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style>`);
  await page.evaluate(async (groups) => {
    for (const [family, characters] of Object.entries(groups)) {
      for (const character of characters) {
        const item = document.createElement("p");
        item.style.fontFamily = `"${family}"`;
        item.style.fontWeight = "700";
        item.textContent = character;
        document.body.append(item);
      }
    }
    document.body.getBoundingClientRect();
    await document.fonts.ready;
  }, all);

  const missing = { "Card Name": new Set<string>(), "Card Sans": new Set<string>() };
  const order = Object.entries(all).flatMap(([family, characters]) =>
    characters.map((character) => [family as keyof typeof all, character] as const));
  const tools = await page.context().newCDPSession(page);
  try {
    await tools.send("DOM.enable");
    await tools.send("CSS.enable");
    const { root } = await tools.send("DOM.getDocument");
    const { nodeIds } = await tools.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "p" });
    for (const [i, nodeId] of nodeIds.entries()) {
      const { fonts } = await tools.send("CSS.getPlatformFontsForNode", { nodeId });
      const [family, character] = order[i];
      if (fonts.some((font) => !font.isCustomFont)) missing[family].add(character);
    }
  } finally {
    await tools.detach();
  }

  return used.flatMap(({ file, name, rest }) => {
    const characters = new Set([
      ...name.filter((character) => missing["Card Name"].has(character)),
      ...rest.filter((character) => missing["Card Sans"].has(character)),
    ]);
    if (characters.size === 0) return [];
    const list = [...characters].map((character) => `"${character}"`);
    return [{ file, field: "", message: `the card fonts don't have ${either(list)}. Use other characters.` }];
  });
}

/** `show` puts both sides of the cards on the page, fronts first. Without `rulesBacks`, backs have no text to check. */
type TextCheck = { css: string; rulesBacks: boolean; show: () => Promise<void> };

/** Every reason the text of these cards can't be printed, in deck order. */
export async function checkText(page: Page, cards: DeckCard[], { css, rulesBacks, show }: TextCheck): Promise<Problem[]> {
  const missing = await findMissingCharacters(page, cards, css, rulesBacks);
  await show();
  const problems = [...missing, ...(await findOverflow(page, cards))];
  return cards.flatMap(({ file }) => problems.filter((problem) => problem.file === file));
}
