import assert from "node:assert/strict";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { loadDeck } from "../src/load.ts";
import { renderCards } from "../src/render.ts";
import { corner, textsIn } from "./helpers/check-card.ts";
import { near } from "./helpers/check-page.ts";
import { makePictures } from "./helpers/picture.ts";
import { DECK, makeProject } from "./helpers/project.ts";
import { readPdf } from "./helpers/read-pdf.ts";

const IDS = ["longsword", "shortbow", "fire-bolt", "burning-hands", "cure-wounds", "magic-missile"];
const fileOf = (id: string) => `cards/${["longsword", "shortbow"].includes(id) ? "weapons" : "spells"}/${id}.json`;

/** Gives the test cards these pictures, in order. `undefined` leaves a card without one. */
async function printWith(t: TestContext, pictures: ({ name: string; data: Uint8Array | string } | undefined)[]) {
  const { folder, write, change } = await makeProject(t);
  const ids = IDS.slice(0, pictures.length);
  await change(DECK, { cards: ids.map((id) => ({ id })) });
  for (const [i, picture] of pictures.entries()) {
    if (picture) await write(`assets/art/${picture.name}`, picture.data);
    await change(fileOf(ids[i]), { art: picture && `assets/art/${picture.name}` });
  }
  const { cards } = await loadDeck(DECK, folder);
  const { pdfs, warnings, errors } = await renderCards(cards);
  assert.deepEqual(errors, []);
  const [page] = await readPdf(pdfs!.fronts);
  return { page, warnings: warnings.filter(({ file }) => file !== "") };
}

const [png, jpeg, webp, tall, wide, narrow, low] = await makePictures([
  { type: "png", width: 626, height: 319 },
  { type: "jpeg", width: 1252, height: 638 },
  { type: "webp", width: 626, height: 319 },
  { type: "png", width: 700, height: 1400 },
  { type: "png", width: 2000, height: 330 },
  { type: "png", width: 625, height: 319 },
  { type: "png", width: 626, height: 318 },
]);

test("pictures fill the art zone, centred and in proportion", async (t) => {
  const { page, warnings } = await printWith(t, [
    { name: "a.png", data: png }, { name: "b.jpg", data: jpeg }, { name: "c.webp", data: webp },
    { name: "tall.png", data: tall }, { name: "wide.png", data: wide },
  ]);
  assert.deepEqual(warnings, []);
  assert.equal(page.pictures.length, 5);
  for (let slot = 0; slot < 5; slot++) {
    const at = corner(slot);
    const picture = page.pictures.find(({ x, y }) => Math.hypot(x - at.x - 5, y - at.y - 11) < 0.2);
    assert.ok(picture, `picture ${slot + 1} starts at the corner of the art zone`);
    // Chromium crops to whole pixels, so the stored picture can be slightly larger than the area that shows.
    near(picture.width, 53, 0.2, "width");
    near(picture.height, 27, 0.2, "height");
    // The picture is already cropped in the PDF, so its pixels show how it was cropped.
    near(picture.shape, 53 / 27, 0.02, "proportions, so it isn't stretched");
    near(picture.first + picture.last, 255, 6, "the same amount is cropped from both sides");
    if (slot > 2) assert.ok(picture.first > 40, "a picture of another shape is cropped");
    assert.ok(!textsIn(page, at).some(({ text }) => /^(Weapon|Spell)$/.test(text)), "no card type over a picture");
    const inArt = ({ x, y, width, height }: { x: number; y: number; width: number; height: number }) =>
      x >= at.x + 4.8 && x + width <= at.x + 58.2 && y >= at.y + 10.8 && y + height <= at.y + 38.2;
    assert.ok(!page.fills.some((fill) => fill.colour.toLowerCase() === "#2b2118" && inArt(fill)), "no type icon over a picture");
    assert.ok(page.lines.some(({ colour, points }) => colour?.toLowerCase() === "#b08d3c" && points.length >= 4 &&
      points.every((point) => inArt({ ...point, width: 0, height: 0 }))), "a gold outline around the picture");
  }
});

test("small pictures are used, with a warning", async (t) => {
  const { page, warnings } = await printWith(t, [{ name: "a.png", data: narrow }, { name: "b.png", data: low }]);
  assert.equal(page.pictures.length, 2);
  assert.deepEqual(warnings.map(({ file, field }) => [file, field]), [[fileOf("longsword"), "art"], [fileOf("shortbow"), "art"]]);
  assert.match(warnings[0].message, /625 × 319 px.*626 × 319 px/);
  assert.match(warnings[1].message, /626 × 318 px.*626 × 319 px/);
});

test("a file that isn't a usable picture is a warning, and the card type shows instead", async (t) => {
  const gif = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");
  const files = [
    { name: "text.png", data: "not a picture" }, { name: "cut.png", data: png.subarray(0, 60) }, { name: "a.gif", data: gif },
    { name: "a.svg", data: '<svg xmlns="http://www.w3.org/2000/svg" width="700" height="700"/>' },
    { name: "empty.jpg", data: new Uint8Array() }, { name: "cut.jpg", data: jpeg.subarray(0, jpeg.length * 0.9) },
  ];
  const { page, warnings } = await printWith(t, files);
  assert.equal(page.pictures.length, 0);
  assert.deepEqual(warnings.map(({ file, field }) => [file, field]), IDS.map((id) => [fileOf(id), "art"]));
  warnings.forEach(({ message }, i) => {
    assert.ok(message.includes(files[i].name) && message.includes("PNG, JPEG or WebP"), message);
    assert.ok(message.includes(`the type icon and ${i < 2 ? '"Weapon"' : '"Spell"'} instead`), message);
    assert.ok(textsIn(page, corner(i)).some(({ text }) => text === (i < 2 ? "Weapon" : "Spell")));
  });
});

test("badges show over a picture on parchment", async (t) => {
  const { folder, write, change } = await makeProject(t);
  await write("a.png", png);
  await change(fileOf("fire-bolt"), { art: "a.png", concentration: true, ritual: true });
  await change(DECK, { cards: [{ id: "fire-bolt" }] });
  const { pdfs } = await renderCards((await loadDeck(DECK, folder)).cards);
  const [page] = await readPdf(pdfs!.fronts);
  for (const badge of ["Concentration", "Ritual"]) {
    const text = textsIn(page, corner(0)).find((item) => item.text === badge);
    assert.ok(text, badge);
    assert.ok(page.fills.some(({ colour, x, y, width, height }) => colour === "#f6ecd4" && width < 30 && height < 6 &&
      x < 10.5 + text.x - text.width / 2 && x + width > 10.5 + text.x + text.width / 2 && y < 16.5 + text.y - 2 && y + height > 16.5 + text.y),
      `${badge} is on parchment`);
  }
});

test("every card in the character decks has its own picture", async () => {
  for (const name of ["tedona", "ren2", "ray2", "darius", "aiai"]) {
    const { cards, warnings, errors } = await loadDeck(`decks/${name}.json`);
    assert.deepEqual([errors, warnings], [[], []], name);
    for (const { card } of cards) assert.ok(card.art?.endsWith(`/${card.id}.png`), card.id);
  }
});
