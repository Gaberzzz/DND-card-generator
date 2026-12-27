import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { loadDeck } from "../src/load.ts";
import { renderCards } from "../src/render.ts";
import { backCorner, backTexts, checkBack } from "./helpers/check-card.ts";
import { checkSamePage, near } from "./helpers/check-page.ts";
import { TEST_CARDS, entries, printCards, spell, weapon } from "./helpers/print-cards.ts";
import { makePictures } from "./helpers/picture.ts";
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
    assert.ok(card.type === "weapon" || card.type === "spell");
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
  const name = 7.5 + ((0.976 - 0.372) / 2) * 10 * PT;
  const rules = 11 + LINE / 2 + ((0.8 - 0.2) / 2) * 7 * PT;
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
  const longName = spell({ name: "Protection from Evil and Good", tip: undefined });
  const { backs: [page] } = await printCards(entries(symbols, longName));
  checkBack(page, backCorner(0), {
    name: "Q&A", id: "fire-bolt",
    rules: `<b>One</b> & two. Three. ${more}`,
  });
  checkBack(page, backCorner(1), { name: longName.name, nameSize: 8.46, id: "fire-bolt", rules: `${longName.rules} ${more}` });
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

// Picture backs

const folder = await mkdtemp(join(tmpdir(), "backs-"));
after(() => rm(folder, { recursive: true, force: true }));
const [exact, jpeg, webp, tall, wide, narrow, low, large] = await makePictures([
  { type: "png", width: 674, height: 969 },
  { type: "jpeg", width: 1348, height: 1938 },
  { type: "webp", width: 674, height: 969 },
  { type: "png", width: 700, height: 2100 },
  { type: "png", width: 2000, height: 1000 },
  { type: "png", width: 673, height: 969 },
  { type: "png", width: 674, height: 968 },
  { type: "jpeg", width: 1200, height: 1400 },
]);

async function backArt(name: string, data: Uint8Array | string) {
  await writeFile(join(folder, name), data);
  return { path: join(folder, name), written: name, file: DECK };
}
const aboutBack = (problems: { file: string; field: string; message: string }[]) => problems.filter(({ field }) => field === "backArt");

test("a picture fills every back inside the border, centred and in proportion", async () => {
  for (const [name, data, shape] of [
    ["exact.png", exact, 674 / 969], ["a.jpg", jpeg, 674 / 969], ["a.webp", webp, 674 / 969],
    ["tall.png", tall, 1 / 3], ["wide.png", wide, 2],
  ] as const) {
    const { backs: [page] } = await printCards(TEST_CARDS.slice(0, 4), {}, await backArt(name, data));
    assert.equal(page.pictures.length, 4, "blank slots stay blank");
    assert.equal(page.textures.length, 0, "no parchment texture over a picture back");
    assert.equal(page.texts.length, 1, "no words but the sheet label");
    // White behind the picture would show as a thin line along its edges.
    assert.ok(page.fills.every(({ colour }) => colour.toLowerCase() === "#3a2a1c"), "only the border colour is behind it");
    for (let slot = 0; slot < 4; slot++) {
      const at = backCorner(slot);
      assert.ok(page.fills.some(({ x, y, width, height }) =>
        Math.hypot(x - at.x, y - at.y) < 0.1 && Math.hypot(width - 63, height - 88) < 0.05), "border");
      const picture = page.pictures.find(({ visible }) => Math.hypot(visible.x - at.x - 3, visible.y - at.y - 3) < 0.1);
      assert.ok(picture, `${name} on back ${slot + 1}`);
      near(picture.visible.width, 57, 0.1, "visible width");
      near(picture.visible.height, 82, 0.1, "visible height");
      near(picture.shape, shape, 0.001, "the whole picture is stored");
      near(picture.width / picture.height, shape, 0.01, "not stretched");
      near(picture.x + picture.width / 2, at.x + 31.5, 0.1, "centred across");
      near(picture.y + picture.height / 2, at.y + 44, 0.1, "centred down");
      near(Math.min(picture.width / 57, picture.height / 82), 1, 0.005, "no larger than it has to be");
    }
  }
});

test("a picture is turned over with short-edge flip", async () => {
  const settings = { paper: "letter", flip: "short" } as const;
  const { backs: [page] } = await printCards(TEST_CARDS.slice(0, 1), settings, await backArt("exact.png", exact));
  const at = backCorner(0, "letter", "short");
  const [picture] = page.pictures;
  near(picture.visible.x, at.x + 3, 0.1, "across");
  near(picture.visible.y, at.y + 3, 0.1, "down");
  assert.equal(picture.angle, 180);
  const { backs: [upright] } = await printCards(TEST_CARDS.slice(0, 1), {}, await backArt("exact.png", exact));
  assert.equal(upright.pictures[0].angle, 0);
});

test("a small back picture is used, with one warning", async () => {
  for (const [name, data, size] of [["narrow.png", narrow, "673 × 969 px"], ["low.png", low, "674 × 968 px"]] as const) {
    const { pdfs, warnings } = await renderCards(TEST_CARDS, {}, await backArt(name, data));
    const [warning, ...others] = aboutBack(warnings);
    assert.deepEqual(others, []);
    assert.equal(warning.file, DECK);
    assert.ok(warning.message.includes(size) && warning.message.includes("674 × 969 px"), warning.message);
    assert.equal(pdfs && Buffer.from(pdfs.backs).length > 0, true);
  }
  assert.deepEqual(aboutBack((await renderCards(TEST_CARDS, {}, await backArt("exact.png", exact))).warnings), []);
});

test("an unreadable back picture gives one warning and rules backs", async () => {
  const [entry] = TEST_CARDS;
  for (const [name, data] of [["text.png", "not a picture"], ["cut.jpg", jpeg.subarray(0, jpeg.length * 0.9)]] as const) {
    const art = await backArt(name, data);
    const { warnings } = await renderCards([entry], {}, art);
    assert.deepEqual(aboutBack(warnings).map(({ file }) => file), [DECK]);
    assert.match(aboutBack(warnings)[0].message, /can't be read.*rules/);
    const { backs: [page] } = await printCards([entry], {}, art);
    assert.equal(page.pictures.length, 0);
    assert.ok(find(page, 0, "Longsword"));
  }
});

test("rules are checked only if they will be printed", async () => {
  const cards = entries(spell({ rules: "word ".repeat(400) }), spell({ rules: "漢" }));
  const errorsWith = async (art?: Awaited<ReturnType<typeof backArt>>) => (await renderCards(cards, {}, art)).errors.map(({ field }) => field);
  assert.deepEqual(await errorsWith(await backArt("exact.png", exact)), []);
  assert.deepEqual(await errorsWith(), ["back rules", ""]);
  assert.deepEqual(await errorsWith(await backArt("text.png", "not a picture")), ["back rules", ""]);
});

test("90 picture backs take under 30 seconds, and a second run gives the same pages", async () => {
  const cards = entries(...Array.from({ length: 90 }, (_, i) => TEST_CARDS[i % 6].card));
  const art = await backArt("large.jpg", large);
  const start = performance.now();
  const first = await printCards(cards, {}, art);
  const time = performance.now() - start;
  assert.ok(time < 30_000, `${time} ms`);
  assert.equal(first.backs[9].pictures.length, 9);
  const second = await printCards(cards, {}, art);
  first.combined.forEach((page, i) => checkSamePage(page, second.combined[i]));
});
