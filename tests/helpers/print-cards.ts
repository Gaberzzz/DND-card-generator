import assert from "node:assert/strict";
import { loadDeck } from "../../src/load.ts";
import type { Card, Character, Spell, Weapon } from "../../src/schema.ts";
import { renderCards } from "../../src/render.ts";
import type { BackArt } from "../../src/load.ts";
import type { PrintSettings } from "../../src/render.ts";
import { readPdf } from "./read-pdf.ts";

export const { cards: TEST_CARDS } = await loadDeck("decks/test-cards.json");
const [longsword, , fireBolt] = TEST_CARDS.map(({ card }) => card);
export const weapon = (changes: Partial<Weapon> = {}): Card => ({ ...(longsword as Weapon), ...changes });
export const spell = (changes: Partial<Spell> = {}): Card => ({ ...(fireBolt as Spell), ...changes });

/** Gives each card its own file name: card-1.json, card-2.json and so on. */
export const entries = (...cards: Card[]) => cards.map((card, i) => ({ card, qty: 1, file: `card-${i + 1}.json` }));

export async function printCards(
  cards: typeof TEST_CARDS,
  settings: Partial<PrintSettings> = {},
  backArt?: BackArt,
  character?: Character,
) {
  const { pdfs, errors } = await renderCards(cards, settings, backArt, character);
  assert.deepEqual(errors, []);
  assert.ok(pdfs);
  return { fronts: await readPdf(pdfs.fronts), backs: await readPdf(pdfs.backs), combined: await readPdf(pdfs.combined) };
}
