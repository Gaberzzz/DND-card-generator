import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDeck } from "../src/load.ts";
import { backCorner, backTexts, checkBack } from "./helpers/check-card.ts";
import { checkSamePage, near } from "./helpers/check-page.ts";
import { TEST_CARDS, entries, printCards, spell, weapon } from "./helpers/print-cards.ts";
import { DECK, makeProject } from "./helpers/project.ts";
import type { PdfPage } from "./helpers/read-pdf.ts";

const PT = 25.4 / 72;
const LINE = 7 * 1.15 * PT;

const find = (page: PdfPage, slot: number, wanted: string) => {
  const found = backTexts(page, backCorner(slot)).find((item) => item.text.trim().startsWith(wanted));
  assert.ok(found, `${wanted} on back ${slot + 1}`);
  return { left: found.x - found.width / 2, y: found.y };
};

test("the six test cards have all their rules on their backs, mirrored", async () => {
  const { backs: [page] } = await printCards(TEST_CARDS);
  TEST_CARDS.forEach(({ card }, slot) => {
    const more = card.type === "weapon"
      ? `Only if you have Weapon Mastery ${card.mastery!.name}: ${card.mastery!.text}`
      : `At higher levels ${card.scaling} Components: verbal, somatic`;
    checkBack(page, backCorner(slot), { name: card.name, rules: `${card.rules} ${more}`, id: card.id });
  });
  const onCards = TEST_CARDS.reduce((sum, _, slot) => sum + backTexts(page, backCorner(slot)).length, 0);
  assert.equal(page.texts.length, onCards + 1, "nothing but the sheet label is outside the cards");
});

test("zones are where they should be, on weapons and spells", async () => {
  const { backs: [page] } = await printCards(TEST_CARDS);
  // Baselines, from each font's own ascent and descent: 0.8 and 0.2 for Alegreya Sans, 0.976 and 0.372 for Cinzel.
  const name = 9 + ((0.976 - 0.372) / 2) * 10 * PT;
  const rules = 14 + LINE / 2 + ((0.8 - 0.2) / 2) * 7 * PT;
  const footer = 81 + ((0.8 - 0.2) / 2) * 6 * PT;
  for (const [slot, words] of [[0, ["Longsword", "Versatile", "longsword"]], [2, ["Fire Bolt", "Make a", "fire-bolt"]]] as const) {
    [name, rules, footer].forEach((down, i) => {
      const { left, y } = find(page, slot, words[i]);
      near(left, 5, 0.1, `${words[i]}, across`);
      near(y, down, 0.1, `${words[i]}, down`);
    });
  }
});

test("parts are set apart, and line breaks and symbols are kept", async () => {
  const symbols = spell({ name: "Q&A", rules: "<b>One</b> & two.\nThree." });
  const more = "At higher levels 2d10 at level 5, 3d10 at level 11, 4d10 at level 17 Components: verbal, somatic";
  const twoLines = spell({ name: "Protection from Evil and Good", tip: undefined });
  const { backs: [page] } = await printCards(entries(symbols, twoLines));
  checkBack(page, backCorner(0), {
    name: "Q&A", id: "fire-bolt",
    rules: `<b>One</b> & two. Three. ${more}`,
  });
  checkBack(page, backCorner(1), { name: twoLines.name, id: "fire-bolt", rules: `${twoLines.rules} ${more}` });
  const down = ["<b>One", "Three.", "At higher", "2d10", "Components"].map((words) => find(page, 0, words).y);
  [LINE, LINE + 1.5, LINE, LINE + 1.5].forEach((gap, i) => near(down[i + 1] - down[i], gap, 0.1, `gap ${i + 1}`));
});

test("600 characters of rules fit on a spell", async () => {
  const text = TEST_CARDS.map(({ card }) => card.rules).join(" ").slice(0, 600).trimEnd();
  const rules = text.padEnd(600, ".");
  const card = spell({ rules, scaling: "+1d6 for each slot level above 1" });
  const { backs: [page] } = await printCards(entries(card));
  checkBack(page, backCorner(0), {
    name: "Fire Bolt", id: "fire-bolt", rules: `${rules} At higher levels +1d6 for each slot level above 1 Components: verbal, somatic`,
  });
});

test("backs are the same whether or not the deck is filled", async (t) => {
  const { folder, change } = await makeProject(t);
  const print = async () => (await printCards((await loadDeck(DECK, folder)).cards)).backs[0];
  const blank = await print();
  const character = {
    modifiers: { STR: 3, DEX: 2, CON: 1, INT: 3, WIS: 1, CHA: 0 }, proficiency: 2, spellAbility: "INT", proficientWeapons: ["longsword"],
  };
  await change(DECK, { fill: true, character });
  checkSamePage(await print(), blank);
});
