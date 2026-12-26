// HTML for one side of a card. The card's place on the page comes from src/pages.ts.

import type { Back } from "../back.ts";
import type { Front, RollDisplay } from "../front.ts";
import { CARD } from "../impose.ts";
import type { Side } from "../pages.ts";

/** `url` is a data URL, and the size is in pixels. */
export type Picture = { url: string; width: number; height: number };

const BORDER = 3;
const BORDER_COLOUR = "#3A2A1C";
/** Layout units per millimetre. Chromium rounds sizes to whole units, so they have to be small. */
const UNITS = 10;

export function escape(text: string): string {
  const codes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  return text.replace(/[&<>"]/g, (character) => codes[character]);
}

function frame(html: string, inside = "#FFFFFF"): string {
  const { width, height } = CARD;
  return [
    `<rect width="${width}" height="${height}" fill="${BORDER_COLOUR}"/>`,
    `<rect x="${BORDER}" y="${BORDER}" width="${width - 2 * BORDER}" height="${height - 2 * BORDER}" fill="${inside}"/>`,
    `<g transform="scale(${1 / UNITS})"><foreignObject width="${width * UNITS}" height="${height * UNITS}">`,
    html,
    "</foreignObject></g>",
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

/** `file` is the card's file, which src/fit.ts puts in its messages. `picture` is a data URL. */
export function drawFront(front: Front, file: string, picture?: string): string {
  const rolls = front.rolls.length > 0 ? front.rolls.map(drawRoll).join("") : cell("", "No roll needed");
  const art = picture ? `<img src="${escape(picture)}">` : front.artLabel;
  return frame(`${card(file, "front")}${[
    zone("title", "front title bar", cell("name", escape(front.name)) + cell("action", front.action.map(escape).join("\n"))),
    zone(picture ? "art picture" : "art", "front art", art + `<div class="badges">${front.badges.map((badge) => `<div class="badge">${badge}</div>`).join("")}</div>`),
    zone("type", "front type line", cell("", escape(front.typeLine))),
    zone("rolls", "front rolls", rolls),
    zone("text", "front text", cell("", front.text.map((line) => `<div>${escape(line)}</div>`).join(""))),
    zone("footer", "front footer", cell("", escape(front.footer))),
  ].join("")}</div>`);
}

/** The same for every card. White behind the picture would show as a thin line along its edges. */
export const drawPictureBack = () =>
  frame('<div class="card"><div class="back-box"><div class="back-picture"></div></div></div>', BORDER_COLOUR);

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

export function drawRulesBack(back: Back, file: string): string {
  const parts = back.parts.map(({ heading, text }) =>
    `<div class="part">${heading ? `<div class="heading">${heading}</div>` : ""}<div>${escape(text)}</div></div>`);
  return frame(`${card(file, "back")}${[
    zone("title", "back title bar", cell("name", escape(back.name))),
    zone("rules", "back rules", cell("", parts.join(""))),
    zone("footer", "back footer", cell("label", escape(back.id))),
  ].join("")}</div>`);
}
