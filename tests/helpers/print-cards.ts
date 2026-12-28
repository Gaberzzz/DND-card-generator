import assert from "node:assert/strict";
import { loadDeck } from "../../src/load.ts";
import { checkCard } from "../../src/schema.ts";
import type { Card, Character, ClassFeature, Feat, MagicItem, Spell, Weapon } from "../../src/schema.ts";
import { renderCards } from "../../src/render.ts";
import type { BackArt, DeckCard } from "../../src/load.ts";
import type { PrintSettings } from "../../src/render.ts";
import { readPdf } from "./read-pdf.ts";

/** A deck's cards without their pictures, so that tests cover the type icons. tests/art.test.ts covers pictures. */
export async function cardsWithoutArt(deck: string): Promise<DeckCard[]> {
  const { cards } = await loadDeck(deck);
  return cards.map((entry) => ({ ...entry, art: undefined, card: { ...entry.card, art: undefined } }));
}

export const TEST_CARDS = await cardsWithoutArt("decks/test-cards.json");
const [longsword, , fireBolt] = TEST_CARDS.map(({ card }) => card);
export const weapon = (changes: Partial<Weapon> = {}): Card => ({ ...(longsword as Weapon), ...changes });
export const spell = (changes: Partial<Spell> = {}): Card => ({ ...(fireBolt as Spell), ...changes });

const { value: ring } = checkCard({
  id: "ring", type: "magic-item", edition: "2024", name: "Ring", category: "ring", rarity: "rare", attunement: false,
  actionType: "action", summary: "A plain ring.", rules: "It does something.", rolls: [],
});
export const magicItem = (changes: Partial<MagicItem> = {}): Card => ({ ...(ring as MagicItem), ...changes });

const { value: lucky } = checkCard({
  id: "lucky", type: "feat", edition: "2024", name: "Lucky", category: "origin", prerequisite: null,
  actionType: null, summary: "You are lucky.", rules: "Luck helps you.", rolls: [],
});
export const feat = (changes: Partial<Feat> = {}): Card => ({ ...(lucky as Feat), ...changes });

const { value: cunning } = checkCard({
  id: "cunning", type: "class-feature", edition: "2024", name: "Cunning", class: "rogue", subclass: null, level: 2,
  actionType: "bonus", summary: "You act quickly.", rules: "Dash, Disengage or Hide.", rolls: [],
});
export const classFeature = (changes: Partial<ClassFeature> = {}): Card => ({ ...(cunning as ClassFeature), ...changes });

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
