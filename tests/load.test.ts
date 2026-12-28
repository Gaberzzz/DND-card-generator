import assert from "node:assert/strict";
import { rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { loadDeck } from "../src/load.ts";
import type { LoadResult, Problem } from "../src/load.ts";
import { DECK, makeProject } from "./helpers/project.ts";

const LONGSWORD = "cards/weapons/longsword.json";
const SHORTBOW = "cards/weapons/shortbow.json";
const FIRE_BOLT = "cards/spells/fire-bolt.json";

const place = ({ file, field }: Problem) => [file, field];

function rejects(result: LoadResult, file: string, field: string, ...parts: string[]) {
  assert.deepEqual(result.errors.map(place), [[file, field]], JSON.stringify(result.errors));
  assert.equal(result.deck, undefined);
  assert.deepEqual(result.cards, []);
  for (const part of parts) {
    assert.ok(result.errors[0].message.includes(part), `"${result.errors[0].message}" should include "${part}"`);
  }
}

const only = (...ids: string[]) => ({ cards: ids.map((id) => ({ id })) });
const WIZARD = {
  modifiers: { STR: -1, DEX: 2, CON: 1, INT: 3, WIS: 1, CHA: 0 },
  proficiency: 2,
  spellAbility: "INT",
  proficientWeapons: [],
};

// Reading files

test("a deck that can't be read is named", async (t) => {
  const { folder, write } = await makeProject(t);
  rejects(await loadDeck("decks/none.json", folder), "decks/none.json", "", "not found");
  rejects(await loadDeck("decks", folder), "decks", "", "can't be read");
  await write(DECK, '{\n  "name": "a",\n  "cards" []\n}');
  rejects(await loadDeck(DECK, folder), DECK, "", "JSON", "line 3");
  await write(DECK, "");
  rejects(await loadDeck(DECK, folder), DECK, "", "JSON");
  await write(DECK, Buffer.from('{"name":"\u00e9"}', "latin1"));
  rejects(await loadDeck(DECK, folder), DECK, "", "UTF-8");
});

test("messages stay on one line", async (t) => {
  const { folder, write } = await makeProject(t);
  await write(DECK, '{"name": "a",\n}\n');
  const { errors } = await loadDeck(DECK, folder);
  assert.equal(errors.length, 1);
  assert.doesNotMatch(errors[0].message, /\n/);
});

test("a card that isn't JSON is named", async (t) => {
  const { folder, write } = await makeProject(t);
  await write(LONGSWORD, "{");
  rejects(await loadDeck(DECK, folder), LONGSWORD, "", "JSON");
});

test("a byte order mark is ignored", async (t) => {
  const { folder, read, write } = await makeProject(t);
  for (const path of [DECK, LONGSWORD]) await write(path, `\uFEFF${JSON.stringify(await read(path))}`);
  assert.deepEqual((await loadDeck(DECK, folder)).errors, []);
});

test("a deck can be given by its full path", async (t) => {
  const { folder } = await makeProject(t);
  assert.deepEqual((await loadDeck(join(folder, DECK), folder)).errors, []);
});

// Finding cards

test("a card that doesn't exist is an error naming every place", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, only("longsword", "axe"));
  rejects(await loadDeck(DECK, folder), DECK, "cards[1].id", '"axe"', "Looked for cards/weapons/axe.json, cards/spells/axe.json, cards/magic-items/axe.json, cards/feats/axe.json and cards/class-features/axe.json.");
});

test("missing card folders give the same error", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, only("axe"));
  await rm(join(folder, "cards"), { recursive: true });
  rejects(await loadDeck(DECK, folder), DECK, "cards[0].id", "cards/weapons/axe.json");
});

test("file names are matched exactly on every system", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, only("longsword"));
  await rename(join(folder, LONGSWORD), join(folder, "cards/weapons/Longsword.json"));
  rejects(await loadDeck(DECK, folder), DECK, "cards[0].id", '"longsword"');
});

test("an ID in several folders is an error naming those files", async (t) => {
  const { folder, read, write } = await makeProject(t);
  await write("cards/spells/longsword.json", await read(LONGSWORD));
  rejects(await loadDeck(DECK, folder), DECK, "cards[0].id", `has two files, ${LONGSWORD} and cards/spells/longsword.json. Keep one.`);
  await write("cards/magic-items/longsword.json", {});
  rejects(await loadDeck(DECK, folder), DECK, "cards[0].id", `has three files, ${LONGSWORD}, cards/spells/longsword.json and cards/magic-items/longsword.json.`);
  await write("cards/feats/longsword.json", {});
  rejects(await loadDeck(DECK, folder), DECK, "cards[0].id",
    `has four files, ${LONGSWORD}, cards/spells/longsword.json, cards/magic-items/longsword.json and cards/feats/longsword.json.`);
  await write("cards/class-features/longsword.json", {});
  rejects(await loadDeck(DECK, folder), DECK, "cards[0].id", `has five files, ${LONGSWORD}, cards/spells/longsword.json, ` +
    "cards/magic-items/longsword.json, cards/feats/longsword.json and cards/class-features/longsword.json.");
});

test("a card listed twice is an error", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, only("longsword", "fire-bolt", "longsword"));
  rejects(await loadDeck(DECK, folder), DECK, "cards[2].id", "longsword", "qty");
});

test("a card's ID and type must match its place", async (t) => {
  const { folder, read, write, change } = await makeProject(t);
  await change(DECK, only("longsword"));
  await change(LONGSWORD, { id: "sword" });
  rejects(await loadDeck(DECK, folder), LONGSWORD, "id", '"sword"', '"longsword"');
  await write(LONGSWORD, { ...(await read(FIRE_BOLT)), id: "longsword" });
  rejects(await loadDeck(DECK, folder), LONGSWORD, "type", '"spell"', '"weapon"');
});

test("a badly formed ID is reported once", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(LONGSWORD, { id: "Long Sword" });
  rejects(await loadDeck(DECK, folder), LONGSWORD, "id", '"Long Sword"');
});

// Editions, characters and art

test("editions must match", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(LONGSWORD, { edition: "2014" });
  rejects(await loadDeck(DECK, folder), LONGSWORD, "edition", "2014", "2024");
});

test("the product spec's filled wizard deck is valid", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, { fill: true, character: WIZARD, ...only("burning-hands") });
  const { errors, deck, warnings } = await loadDeck(DECK, folder);
  assert.deepEqual(errors, []);
  assert.deepEqual(deck?.character, WIZARD);
  assert.deepEqual(warnings.map(place), [["cards/spells/burning-hands.json", "art"]]);
});

test("a deck can have at most 900 cards", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, { cards: [{ id: "longsword", qty: 899 }, { id: "fire-bolt" }] });
  assert.deepEqual((await loadDeck(DECK, folder)).errors, []);
  for (const [qty, total] of [[900, "901"], [1_000_000_000, "1000000001"]] as const) {
    await change(DECK, { cards: [{ id: "longsword", qty }, { id: "fire-bolt" }] });
    rejects(await loadDeck(DECK, folder), DECK, "cards", total, "900");
  }
});

test("a filled deck needs the values its formulas use", async (t) => {
  const { folder, change } = await makeProject(t);
  const drop = (field: string) => Object.fromEntries(Object.entries(WIZARD).filter(([name]) => name !== field));
  const dropModifier = (ability: string) => ({
    ...WIZARD, modifiers: Object.fromEntries(Object.entries(WIZARD.modifiers).filter(([name]) => name !== ability)),
  });
  const check = async (character: unknown, ...ids: string[]) => {
    await change(DECK, { fill: true, character, ...only(...ids) });
    return loadDeck(DECK, folder);
  };
  rejects(await check(dropModifier("STR"), "longsword"), DECK, "character.modifiers.STR", "missing", "Longsword");
  rejects(await check(drop("proficiency"), "longsword", "fire-bolt"), DECK, "character.proficiency", "Longsword", "Fire Bolt");
  rejects(await check(drop("proficientWeapons"), "longsword", "fire-bolt"), DECK, "character.proficientWeapons", "Longsword");
  rejects(await check(drop("spellAbility"), "burning-hands"), DECK, "character.spellAbility", "Burning Hands");
  rejects(await check(dropModifier("INT"), "cure-wounds"), DECK, "character.modifiers.INT", "Cure Wounds");
  assert.deepEqual((await check({ proficiency: 2, spellAbility: "INT", modifiers: { INT: 3 } }, "fire-bolt")).errors, []);
  assert.deepEqual((await check(undefined, "magic-missile")).errors, []);
  assert.deepEqual((await check(undefined, "longsword")).errors.map(place), [
    [DECK, "character.modifiers.STR"], [DECK, "character.proficiency"], [DECK, "character.proficientWeapons"],
  ]);
  await change(LONGSWORD, { rolls: [{ kind: "attack", formula: ["FINESSE"] }] });
  for (const ability of ["STR", "DEX"]) {
    rejects(await check(dropModifier(ability), "longsword"), DECK, `character.modifiers.${ability}`, "Longsword");
  }
});

test("a wrong character value isn't also reported as missing", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, { fill: true, character: { ...WIZARD, spellAbility: "LUCK" }, ...only("burning-hands") });
  rejects(await loadDeck(DECK, folder), DECK, "character.spellAbility", "LUCK");
  await change(DECK, { character: { ...WIZARD, modifiers: null } });
  rejects(await loadDeck(DECK, folder), DECK, "character.modifiers");
  await change(DECK, { character: "wizard" });
  rejects(await loadDeck(DECK, folder), DECK, "character");
});

test("a blank deck needs no character, but still checks one", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, { character: { modifiers: { STR: 3 } } });
  assert.deepEqual((await loadDeck(DECK, folder)).errors, []);
  await change(DECK, { character: { modifiers: { STR: 16 } } });
  rejects(await loadDeck(DECK, folder), DECK, "character.modifiers.STR", "16", "from -5 to 10");
});

test("proficient weapons must be weapon cards", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, { character: { proficientWeapons: ["shortbow", "fire-bolt"] } });
  rejects(await loadDeck(DECK, folder), DECK, "character.proficientWeapons[1]", '"fire-bolt"', "cards/weapons/fire-bolt.json");
});

test("missing art is a warning, and says which kind", async (t) => {
  const { folder, write, change } = await makeProject(t);
  await change(DECK, only("longsword", "shortbow", "fire-bolt"));
  await write("assets/art/sword.png", "image");
  await change(LONGSWORD, { art: "assets/art/sword.png" });
  await change(SHORTBOW, { art: "assets/art/none.png" });
  const { errors, warnings, cards } = await loadDeck(DECK, folder);
  assert.deepEqual(errors, []);
  assert.equal(cards.length, 3);
  assert.deepEqual(warnings.map(place), [[SHORTBOW, "art"], [FIRE_BOLT, "art"]]);
  assert.match(warnings[0].message, /assets\/art\/none\.png.*not found, so the front shows the type icon and "Weapon" instead\.$/);
  assert.match(warnings[1].message, /none given, so the front shows the type icon and "Spell" instead\.$/);
});

test("a back picture that isn't there is a warning, and says which kind", async (t) => {
  const { folder, write, change } = await makeProject(t);
  const load = async (changes: object) => {
    await change(DECK, { back: undefined, backArt: undefined, ...changes });
    const { deck, errors, warnings, backArt } = await loadDeck(DECK, folder);
    assert.deepEqual(errors, []);
    assert.ok(deck);
    return { backArt, warnings: warnings.filter(({ file }) => file === DECK) };
  };
  for (const [changes, message] of [
    [{ back: "art" }, /none given.*rules/], [{ back: "art", backArt: " " }, /none given.*rules/],
    [{ back: "art", backArt: "none.png" }, /"none\.png".*not found.*rules/], [{ back: "art", backArt: "cards" }, /"cards".*not found/],
  ] as const) {
    const { backArt, warnings } = await load(changes);
    assert.equal(backArt, undefined);
    assert.deepEqual(warnings.map(place), [[DECK, "backArt"]]);
    assert.match(warnings[0].message, message);
  }
  await write("back.png", "image");
  const found = { path: join(folder, "back.png"), written: "back.png", file: DECK };
  assert.deepEqual(await load({ back: "art", backArt: "back.png" }), { backArt: found, warnings: [] });
  for (const backArt of ["back.png", "none.png"]) {
    assert.deepEqual(await load({ back: "rules", backArt }), { backArt: undefined, warnings: [] });
  }
});

// Several mistakes at once

test("one run reports every mistake, deck first and then cards in deck order", async (t) => {
  const { folder, change, write } = await makeProject(t);
  await change(DECK, { cards: [{ id: "fire-bolt", qty: 0 }, { id: "axe" }, { id: "shortbow" }, { id: "longsword" }] });
  await change(FIRE_BOLT, { summary: "", edition: "2014" });
  await write(SHORTBOW, "{");
  await change(LONGSWORD, { name: undefined, tips: "a" });
  const first = await loadDeck(DECK, folder);
  assert.deepEqual(first.errors.map(place), [
    [DECK, "cards[0].qty"],
    [DECK, "cards[1].id"],
    [FIRE_BOLT, "summary"],
    [FIRE_BOLT, "edition"],
    [SHORTBOW, ""],
    [LONGSWORD, "name"],
    [LONGSWORD, "tips"],
  ]);
  assert.deepEqual(await loadDeck(DECK, folder), first);
});

// Adding cards

test("a new weapon and spell need only a file and a deck entry", async (t) => {
  const { folder, read, write } = await makeProject(t);
  await write("cards/weapons/battleaxe.json", { ...(await read(LONGSWORD)), id: "battleaxe", name: "Battleaxe" });
  await write("cards/spells/ray-of-frost.json", { ...(await read(FIRE_BOLT)), id: "ray-of-frost", name: "Ray of Frost" });
  await write("mine.json", { name: "Mine", edition: "2024", cards: [{ id: "battleaxe", qty: 4 }, { id: "ray-of-frost" }] });
  const { errors, cards } = await loadDeck("mine.json", folder);
  assert.deepEqual(errors, []);
  assert.deepEqual(cards.map(({ card, qty }) => [card.name, qty]), [["Battleaxe", 4], ["Ray of Frost", 1]]);
});

test("a broken card the deck doesn't name has no effect", async (t) => {
  const { folder, write } = await makeProject(t);
  const before = await loadDeck(DECK, folder);
  await write("cards/weapons/unfinished.json", "{");
  assert.deepEqual(await loadDeck(DECK, folder), before);
});

test("100 different cards load in under 2 seconds", async (t) => {
  const { folder, read, write } = await makeProject(t);
  const base = await read(LONGSWORD);
  const ids = Array.from({ length: 100 }, (_, i) => `sword-${i}`);
  await Promise.all(ids.map((id) => write(`cards/weapons/${id}.json`, { ...base, id })));
  await write(DECK, { name: "Big", edition: "2024", ...only(...ids) });
  const start = performance.now();
  const { errors, cards } = await loadDeck(DECK, folder);
  const time = performance.now() - start;
  assert.deepEqual(errors, []);
  assert.equal(cards.length, 100);
  assert.ok(time < 2000, `${time} ms`);
});

// Magic items

const SWORD = "cards/magic-items/longsword-plus-1.json";

test("a magic weapon gets its base weapon's card, whether or not the deck has it", async (t) => {
  const { folder, read, change } = await makeProject(t);
  for (const ids of [["longsword-plus-1"], ["longsword", "longsword-plus-1"]]) {
    await change(DECK, only(...ids));
    const { errors, cards, warnings } = await loadDeck(DECK, folder);
    assert.deepEqual(errors, []);
    assert.deepEqual(cards.map(({ card }) => card.id), ids);
    const { card } = cards.at(-1)!;
    assert.ok(card.type === "magic-item");
    assert.deepEqual(card.base, await read(LONGSWORD));
    assert.equal(warnings.length, ids.length, "only cards in the deck need art");
  }
});

test("a mistake in a base weapon is reported once, against its own file", async (t) => {
  const { folder, read, write, change } = await makeProject(t);
  await write("cards/magic-items/other.json", { ...(await read(SWORD)), id: "other" });
  await change(LONGSWORD, { edition: "2014" });
  for (const ids of [["longsword-plus-1"], ["longsword-plus-1", "longsword", "other"]]) {
    await change(DECK, only(...ids));
    rejects(await loadDeck(DECK, folder), LONGSWORD, "edition", "2014", "2024");
  }
});

test("a base weapon with no card is an error, beside any other mistake", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, only("longsword-plus-1"));
  await change(SWORD, { baseWeapon: "longswrd" });
  rejects(await loadDeck(DECK, folder), SWORD, "baseWeapon", 'no weapon has the ID "longswrd". Looked for cards/weapons/longswrd.json.');
  await change(SWORD, { rarity: "epic" });
  assert.deepEqual((await loadDeck(DECK, folder)).errors.map(place), [[SWORD, "rarity"], [SWORD, "baseWeapon"]]);
});

test("magic ammunition has no base weapon", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, only("longsword-plus-1"));
  await change(SWORD, { baseWeapon: undefined, ammunition: true });
  const { errors, cards } = await loadDeck(DECK, folder);
  assert.deepEqual(errors, []);
  assert.ok(!("base" in cards[0].card));
});

test("a filled deck asks only for what its magic items use", async (t) => {
  const { folder, change } = await makeProject(t);
  const missing = async (character: object | undefined, ...ids: string[]) => {
    await change(DECK, { fill: true, character, ...only(...ids) });
    return (await loadDeck(DECK, folder)).errors;
  };
  assert.deepEqual(await missing(undefined, "wand-of-fireballs", "potion-of-healing"), []);
  assert.deepEqual((await missing(undefined, "wand-of-fireballs", "staff-of-fire")).map(({ field }) => field),
    ["character.proficiency", "character.spellAbility"]);
  const [error, ...others] = await missing({ modifiers: { STR: 3 }, proficiency: 2 }, "longsword-plus-1");
  assert.deepEqual(others, []);
  assert.equal(error.field, "character.proficientWeapons");
  assert.match(error.message, /\+1 Longsword/);
});

test("a proficient weapon that is a magic item's ID points to its base weapon's", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, { character: { proficientWeapons: ["longsword-plus-1"] } });
  rejects(await loadDeck(DECK, folder), DECK, "character.proficientWeapons[0]",
    'no weapon has the ID "longsword-plus-1". Looked for cards/weapons/longsword-plus-1.json. For a magic weapon, use its base weapon\'s ID.');
});

// Feats

test("a filled deck asks only for what its feats use", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, { fill: true, character: undefined, ...only("archery", "boon-of-fate") });
  assert.deepEqual((await loadDeck(DECK, folder)).errors, []);
  await change(DECK, only("archery", "alert"));
  assert.deepEqual((await loadDeck(DECK, folder)).errors.map(({ field }) => field).sort(), ["character.modifiers.DEX", "character.proficiency"]);
});

test("a filled deck asks for the class level a LEVEL circle needs, and a blank deck doesn't", async (t) => {
  const { folder, change, write } = await makeProject(t);
  await write("cards/class-features/second-wind.json", {
    id: "second-wind", type: "class-feature", edition: "2024", name: "Second Wind", class: "fighter", subclass: null, level: 1,
    actionType: "bonus", summary: "Regain Hit Points.", rules: "Heal 1d10 plus your Fighter level.",
    rolls: [{ kind: "heal", dice: "1d10", formula: ["LEVEL"] }],
  });
  await change(DECK, { ...only("second-wind"), fill: false, character: undefined });
  assert.deepEqual((await loadDeck(DECK, folder)).errors, []);
  await change(DECK, { fill: true, character: { classLevels: { rogue: 2 } } });
  rejects(await loadDeck(DECK, folder), DECK, "character.classLevels.fighter", "missing. A filled deck needs it for Second Wind.");
  await change(DECK, { character: { classLevels: { fighter: 3 } } });
  assert.deepEqual((await loadDeck(DECK, folder)).errors, []);
});
