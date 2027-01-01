// HTML for one side of a card. The card's place on the page comes from src/pages.ts.

import type { Back } from "../back.ts";
import type { Front, RollDisplay } from "../front.ts";
import { drawIcon } from "../icons.ts";
import type { IconName } from "../icons.ts";
import { CARD } from "../impose.ts";
import type { Side } from "../pages.ts";
import { BORDER, BORDER_COLOUR, drawFrame } from "./frame.ts";

/** `url` is a data URL, and the size is in pixels. */
export type Picture = { url: string; width: number; height: number };

/** Layout units per millimetre. Chromium rounds sizes to whole units, so they have to be small. */
const UNITS = 10;

export function escape(text: string): string {
  const codes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  return text.replace(/[&<>"]/g, (character) => codes[character]);
}

/** The border, then the decoration under the text, the text, and the decoration over it. */
function frame(html: string, { under, over }: { under: string; over: string }): string {
  const { width, height } = CARD;
  return [
    `<rect width="${width}" height="${height}" fill="${BORDER_COLOUR}"/>`,
    under,
    `<g transform="scale(${1 / UNITS})"><foreignObject width="${width * UNITS}" height="${height * UNITS}">`,
    html,
    "</foreignObject></g>",
    over,
  ].join("");
}

/** Opens one side of a card. src/fit.ts measures each file and side once. */
const card = (file: string, side: Side) => `<div class="card" data-file="${escape(file)}" data-side="${side}">`;

/** A piece of text that must stay inside its zone. No spaces around it, because rolls keep them. */
const cell = (name: string, html: string) => `<div class="cell ${name}">${html}</div>`;
const zone = (name: string, title: string, html: string) => `<div class="zone ${name}" data-zone="${title}">${html}</div>`;

function drawRoll({ heading, before, dice, circle, after, number, label }: RollDisplay): string {
  const words = (text: string) => `<small>${escape(text)}</small>`;
  const line = [
    before && words(`${before} `),
    `<span>${escape(dice)}${circle && dice !== "DC" ? " +" : ""}</span>`,
    circle ? `<i class="circle">${number === undefined ? "" : escape(number)}</i>` : "",
    after && words(` ${after}`),
  ].join("");
  return cell("roll", `<div class="heading">${escape(heading)}</div><div class="dice">${line}</div><div class="label">${escape(label)}</div>`);
}

/** An icon and the first word after it, which can't be split across lines. */
function withIcon(icon: string, text: string): string {
  const first = text.split(" ")[0];
  const rest = text.slice(first.length);
  return `<span class="with-icon">${icon}${escape(first)}</span>${escape(rest)}`;
}

/** `size` is the font size in layout units, for a name that is too long for the usual size in card.css. */
const drawName = (name: string, size?: number) =>
  cell("name", size === undefined ? escape(name) : `<span style="font-size: ${size}px">${escape(name)}</span>`);

/**
 * `file` is the card's file, which src/fit.ts puts in its messages. `picture` is a data URL. `nameSize` comes
 * from `fitNames` in src/fit.ts.
 */
export function drawFront(front: Front, file: string, { picture, nameSize }: { picture?: string; nameSize?: number } = {}): string {
  const rolls = front.rolls.length > 0 ? front.rolls.map(drawRoll).join("") : cell("", escape(front.noRolls));
  const { bar, typeIcon, kind, bannerIcon } = front.look;
  const art = picture
    ? `<img src="${escape(picture)}">`
    : `<div class="type-icon">${drawIcon(typeIcon, "large")}<div>${escape(front.artLabel)}</div></div>`;
  const { words, condition } = front.banner;
  const tag = `<div class="tag">${cell("", bannerIcon ? withIcon(drawIcon(bannerIcon, "small"), words) : escape(words))}</div>`;
  const badges = front.badges.map((badge) => `<div class="badge">${withIcon(drawIcon(badge.toLowerCase() as IconName, "small"), badge)}</div>`);
  return frame(`${card(file, "front")}${[
    zone("title", "front title bar", drawName(front.name, nameSize)),
    zone(picture ? "art picture" : "art", "front art", art + `<div class="badges">${badges.join("")}</div>`),
    zone(`banner ${kind}`, "front ability banner", tag + (condition === undefined ? "" : cell("condition", escape(condition)))),
    zone("type", "front type line", cell("", withIcon(drawIcon(typeIcon, "small"), front.typeLine))),
    zone("rolls", "front rolls", rolls),
    zone("text", "front text", cell("", front.text.map((line) => `<div>${escape(line)}</div>`).join(""))),
    zone("footer", "front footer", cell("", escape(front.footer))),
  ].join("")}</div>`, drawFrame("front", bar));
}

/** The same for every card. White behind the picture would show as a thin line along its edges. */
export const drawPictureBack = () =>
  frame('<div class="card"><div class="back-box"><div class="back-picture"></div></div></div>', { under: "", over: "" });

/**
 * The picture for picture backs, whole and centred, at the smallest size that covers the space. It is in the CSS so that
 * the page holds it once. `background-size: cover` would crop it again for every card, which takes about 0.1 s each.
 */
export function pictureBackCss({ url, width, height }: Picture): string {
  const [spaceWidth, spaceHeight] = [CARD.width - 2 * BORDER, CARD.height - 2 * BORDER].map((size) => size * UNITS);
  const scale = Math.max(spaceWidth / width, spaceHeight / height);
  const [wide, tall] = [width * scale, height * scale];
  return `.back-picture { left: ${(spaceWidth - wide) / 2}px; top: ${(spaceHeight - tall) / 2}px; width: ${wide}px; height: ${tall}px; background-image: url(${url}); }`;
}

/**
 * The aged-parchment texture over the parchment and title bar of every front and rules back, under the text and
 * art. It is in the CSS so that the page, and each PDF, holds it once. Picture backs have no `data-side`, so it
 * leaves them alone.
 */
export function textureCss(url: string): string {
  const [left, width, height] = [BORDER, CARD.width - 2 * BORDER, CARD.height - 2 * BORDER].map((size) => size * UNITS);
  return `.card[data-side]::before { content: ""; position: absolute; left: ${left}px; top: ${left}px; width: ${width}px; height: ${height}px; background: url(${url}) 0 0 / 100% 100%; }`;
}

export function drawRulesBack(back: Back, file: string, nameSize?: number): string {
  const parts = back.parts.map(({ heading, text }) =>
    `<div class="part">${heading ? `<div class="heading">${heading}</div>` : ""}<div>${escape(text)}</div></div>`);
  return frame(`${card(file, "back")}${[
    zone("title", "back title bar", drawName(back.name, nameSize)),
    zone("rules", "back rules", cell("", parts.join(""))),
    zone("footer", "back footer", cell("label", escape(back.id))),
  ].join("")}</div>`, drawFrame("back", back.bar));
}
