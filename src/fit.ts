// Checks made in the browser before printing. A function passed to page.evaluate must be self-contained,
// because only its own text reaches the browser.

import type { Page } from "playwright";
import { describeBack } from "./back.ts";
import { describeFront } from "./front.ts";
import type { DeckCard, Problem } from "./load.ts";
import type { Card, Character } from "./schema.ts";
import { escape } from "./templates/card.ts";

/** Millimetres to ignore, because Chromium rounds positions slightly. */
const TOLERANCE = 0.05;

/** How far a zone's text, or a circle's `number`, goes past its space, in millimetres. */
type Overflow = { file: string; zone: string; wide: number; tall: number; number?: string };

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
      // A number that doesn't fit its circle is reported once, as a circle problem, after the zone's own.
      // Its text is taken out while the zone is measured, which can't move anything because circles have a
      // fixed size, and put back afterwards.
      const numbers: Overflow[] = [];
      const filled = [...zone.querySelectorAll<HTMLElement>(".circle")].filter((circle) => circle.textContent !== "");
      for (const circle of filled) {
        const content = document.createRange();
        content.selectNodeContents(circle);
        // clientWidth is the inside of the outline before the card is scaled, so it is scaled here too.
        const box = circle.getBoundingClientRect();
        const inside = (box.width * circle.clientWidth) / circle.offsetWidth;
        const over = (content.getBoundingClientRect().width - inside) / scale;
        if (over > tolerance) numbers.push({ file, zone: zone.dataset.zone!, wide: over, tall: 0, number: circle.textContent! });
      }
      const written = filled.map((circle) => circle.textContent!);
      for (const circle of filled) circle.textContent = "";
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
      filled.forEach((circle, i) => (circle.textContent = written[i]));
      [wide, tall] = [wide / scale, tall / scale];
      if (wide > tolerance || tall > tolerance) found.push({ file, zone: zone.dataset.zone!, wide, tall });
      found.push(...numbers);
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
    if (card.type === "magic-item") {
      const { attunement, charges } = card;
      return has(["rules", true], ["attunement", typeof attunement === "string" ? attunement : undefined], ["charges.regain", charges?.regain ?? undefined]);
    }
    if (card.type === "feat") return has(["rules", true], ["prerequisite", card.prerequisite ?? undefined]);
    if (card.type === "class-feature") return has(["rules", true], ["scaling", card.scaling]);
    return card.type === "spell"
      ? has(["rules", true], ["scaling", card.scaling], ["components.m", card.components.m ?? undefined])
      : has(["rules", true], ["mastery", card.mastery]);
  }
  if (zone === "front title bar") return ["name"];
  if (zone === "front ability banner") {
    const time = card.type === "spell" ? ["castingTime", card.castingTime] as const : ["activationTime", "activationTime" in card ? card.activationTime : undefined] as const;
    return has(["condition", card.condition], [time[0], card.actionType ? undefined : time[1]]);
  }
  if (zone === "front type line") {
    // A class feature's type line holds its subclass as written. The rest comes from fixed lists.
    if (card.type === "class-feature") return [card.subclass === null ? "class" : "subclass"];
    // Magic items and feats build their type line from fixed lists.
    if (card.type === "magic-item" || card.type === "feat") return ["category"];
    return ["typeLine"];
  }
  if (zone === "front rolls") {
    return has(["heading", card.rolls.find((roll) => roll.kind === "named")], ["dice", true], ["formula", true], ["countLabel", card.rolls.find((roll) => "count" in roll && roll.count)]);
  }
  if (zone === "front text") {
    return has(["summary", true], ["altDamage", card.type === "weapon" ? card.altDamage : undefined], ["scaling", card.type === "class-feature" ? card.scaling : undefined], ["tip", card.tip]);
  }
  if (card.type === "magic-item") return has(["range", card.range], ["duration", card.duration]);
  if (card.type === "feat" || card.type === "class-feature") return has(["range", card.range], ["uses", card.uses]);
  return card.type === "spell" ? has(["range", true], ["area", card.area], ["duration", true]) : ["range"];
}

const either = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(", ")} or ${words.at(-1)}` : words[0];

/** Finds text that leaves its zone or runs into the text beside it. The cards must be on the page. */
async function findOverflow(page: Page, cards: DeckCard[], cardWidth: number): Promise<Problem[]> {
  const found = await page.evaluate(measureOverflow, { cardWidth, tolerance: TOLERANCE });
  return found.map(({ file, zone, wide, tall, number }) => {
    if (number !== undefined) {
      const message = `the number ${number} is ${wide.toFixed(1)} mm too wide for its circle. Check formula and the deck's character.`;
      return { file, field: zone, message };
    }
    const { card } = cards.find((entry) => entry.file === file)!;
    const sizes = ([[wide, "wide"], [tall, "tall"]] as const)
      .filter(([size]) => size > TOLERANCE)
      .map(([size, way]) => `${size.toFixed(1)} mm too ${way}`);
    return { file, field: zone, message: `${sizes.join(" and ")}. Shorten ${either(fieldsIn(zone, card))}.` };
  });
}

/** Card names are 10 pt, or as small as 8 pt if that is what it takes to fit on one line. In layout units. */
const NAME_SIZE = { usual: 35.28, smallest: 28.224 };
/** The width of the title bar zone, less a little because Chromium rounds letter widths. */
const NAME_SPACE = 530 - 1;

/** Shows names on the page as cards do, so that `fitNames` can measure them. */
export const namesHtml = (names: string[], css: string) =>
  `<!doctype html><meta charset="utf-8"><style>${css}</style>${names.map((name) => `<div><span class="name">${escape(name)}</span></div>`).join("")}`;

/** The font size of each name that is too long for the usual size. `namesHtml` must be on the page. */
export async function fitNames(page: Page, names: string[]): Promise<Map<string, number>> {
  const widths = await page.evaluate(() => [...document.querySelectorAll(".name")].map((name) => name.getBoundingClientRect().width));
  return new Map(names.flatMap((name, i) => {
    if (widths[i] <= NAME_SPACE) return [];
    const size = Math.floor((NAME_SIZE.usual * NAME_SPACE * 100) / widths[i]) / 100;
    return [[name, Math.max(size, NAME_SIZE.smallest)] as const];
  }));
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
async function findMissingCharacters(page: Page, cards: DeckCard[], { css, rulesBacks, character }: Omit<TextCheck, "show" | "cardWidth">): Promise<Problem[]> {
  const used = cards.map(({ card, file }) => {
    const { name, look: _look, ...front } = describeFront(card, character);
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

/**
 * `show` puts both sides of the cards on the page, fronts first. Without `rulesBacks`, backs have no text to
 * check. `character` is the one the fronts were filled in for, if any. `cardWidth` is the printed card's width
 * in millimetres, so overflow is given as it would be measured on paper.
 */
type TextCheck = { css: string; rulesBacks: boolean; character?: Character; cardWidth: number; show: () => Promise<void> };

/** Every reason the text of these cards can't be printed, in deck order. */
export async function checkText(page: Page, cards: DeckCard[], { show, cardWidth, ...check }: TextCheck): Promise<Problem[]> {
  const missing = await findMissingCharacters(page, cards, check);
  await show();
  const problems = [...missing, ...(await findOverflow(page, cards, cardWidth))];
  return cards.flatMap(({ file }) => problems.filter((problem) => problem.file === file));
}
