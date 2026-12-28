// Reads a deck and the cards it names, and makes the checks that need more than one file.

import { readFile, readdir, stat } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { artLabel } from "./front.ts";
import { proficiencyId } from "./resolve.ts";
import { ABILITIES, EDITIONS, TYPES, checkCard, checkDeck, isId, isOneOf, show } from "./schema.ts";
import type { Card, Deck } from "./schema.ts";

/** `file` is as shown to the user. `field` is empty when the problem is the whole file. */
export type Problem = { file: string; field: string; message: string };
/** `file` is the card's own file. `art` is the path of its picture, only if there is a file there. */
export type DeckCard = { card: Card; qty: number; file: string; art?: string };
/** The picture for every back. `written` is its path as the deck has it, and `file` is the deck. */
export type BackArt = { path: string; written: string; file: string };
/** With any error there is no `deck`, and `cards` is empty. `backArt` is there only if the deck uses a picture and it exists. */
export type LoadResult = {
  deck?: Deck;
  cards: DeckCard[];
  backArt?: BackArt;
  warnings: Problem[];
  errors: Problem[];
};

type Data = Record<string, unknown>;
type CardType = Card["type"];
/** `raw` is the file's fields as written, if it has any. `card` is there only if they are all valid. */
type CardRead = { card?: Card; raw?: Data };

const MAX_CARDS = 900;
const FOLDERS: Record<CardType, string> = { weapon: "cards/weapons", spell: "cards/spells", "magic-item": "cards/magic-items", feat: "cards/feats", "class-feature": "cards/class-features" };
const NUMBERS = ["no", "one", "two", "three", "four", "five"];

const isData = (value: unknown): value is Data =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const allOf = (words: string[]) => `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Reads a JSON file, or says why it can't be read. */
async function readJson(path: string): Promise<{ data: unknown } | { reason: string }> {
  let bytes: Uint8Array;
  try {
    bytes = await readFile(path);
  } catch (error) {
    const { code, message } = error as NodeJS.ErrnoException;
    return { reason: code === "ENOENT" ? "file not found." : `can't be read (${message.split(",")[0]}).` };
  }
  let text: string;
  try {
    // Also removes a byte order mark, which some Windows editors add.
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return { reason: "isn't UTF-8 text. Save it again as UTF-8." };
  }
  try {
    return { data: JSON.parse(text) };
  } catch (error) {
    return { reason: `isn't valid JSON (${(error as Error).message.replace(/\s+/g, " ")}).` };
  }
}

async function listFolder(path: string): Promise<Set<string>> {
  try {
    return new Set(await readdir(path));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Set();
    throw error;
  }
}

/** The full path of a picture, or why it can't be used. */
async function findPicture(written: string | undefined, folder: string): Promise<{ path: string } | { reason: string }> {
  if (!written) return { reason: "none given" };
  const path = join(folder, written);
  const found = await stat(path).then((info) => info.isFile(), () => false);
  return found ? { path } : { reason: `${show(written)} was not found` };
}

/** The character fields a card's formulas need that the character doesn't have. */
function missingFields(card: Card, character: Data): string[] {
  const missing: string[] = [];
  const need = (field: string) => {
    if (character[field] === undefined) missing.push(field);
  };
  const needModifier = (ability: string) => {
    const modifiers = character.modifiers === undefined ? {} : character.modifiers;
    // Anything that isn't a group of fields has already been reported.
    if (isData(modifiers) && modifiers[ability] === undefined) missing.push(`modifiers.${ability}`);
  };
  for (const term of card.rolls.flatMap((roll) => ("formula" in roll ? (roll.formula ?? []) : []))) {
    if (term === "PROF") {
      need("proficiency");
      if (proficiencyId(card) !== undefined) need("proficientWeapons");
    } else if (term === "SPELL") {
      need("spellAbility");
      if (isOneOf(ABILITIES, character.spellAbility)) needModifier(character.spellAbility);
    } else if (term === "LEVEL") {
      // The schema only lets class features use it.
      if (card.type === "class-feature") {
        const levels = character.classLevels === undefined ? {} : character.classLevels;
        if (isData(levels) && levels[card.class] === undefined) missing.push(`classLevels.${card.class}`);
      }
    } else if (term === "FINESSE") {
      needModifier("STR");
      needModifier("DEX");
    } else if (isOneOf(ABILITIES, term)) {
      needModifier(term);
    }
  }
  return missing;
}

/** Checks a deck and the cards it names. Card and art paths start from `folder`. */
export async function loadDeck(path: string, folder = "."): Promise<LoadResult> {
  const deckFile = path.split(sep).join("/");
  const deckErrors: Problem[] = [];
  const cardErrors: Problem[] = [];
  const warnings: Problem[] = [];
  const deckError = (field: string, message: string) => deckErrors.push({ file: deckFile, field, message });

  const deckRead = await readJson(resolve(folder, path));
  if ("reason" in deckRead) {
    deckError("", deckRead.reason);
    return { cards: [], warnings, errors: deckErrors };
  }
  const { value: deck, problems } = checkDeck(deckRead.data);
  for (const { field, message } of problems) deckError(field, message);

  // From here on, use whatever parts of the deck are usable, so that all the mistakes show up at once.
  const data = isData(deckRead.data) ? deckRead.data : {};
  const files: Record<CardType, Set<string>> = {
    weapon: await listFolder(join(folder, FOLDERS.weapon)),
    spell: await listFolder(join(folder, FOLDERS.spell)),
    "magic-item": await listFolder(join(folder, FOLDERS["magic-item"])),
    feat: await listFolder(join(folder, FOLDERS.feat)),
    "class-feature": await listFolder(join(folder, FOLDERS["class-feature"])),
  };
  // Names are compared here because Windows and macOS ignore case when opening a file.
  const placesOf = (id: string) => TYPES.filter((type) => files[type].has(`${id}.json`));
  const fileOf = (id: string, type: CardType) => `${FOLDERS[type]}/${id}.json`;

  const total = deck?.cards.reduce((sum, { qty }) => sum + qty, 0) ?? 0;
  if (total > MAX_CARDS) deckError("cards", `${total} cards are too many. Use ${MAX_CARDS} or fewer.`);

  let backArt: BackArt | undefined;
  if (data.back === "art" && (data.backArt === undefined || typeof data.backArt === "string")) {
    const written = data.backArt?.trim();
    const art = await findPicture(written, folder);
    if ("path" in art) backArt = { path: art.path, written: written!, file: deckFile };
    else warnings.push({ file: deckFile, field: "backArt", message: `${art.reason}, so backs show rules instead.` });
  }

  const cards = new Map<string, Card>();
  const artPaths = new Map<string, string>();
  const seen = new Set<string>();
  const reads = new Map<string, Promise<CardRead>>();
  for (const [i, entry] of asList(data.cards).entries()) {
    const id = isData(entry) ? entry.id : undefined;
    if (!isId(id)) continue;
    const field = `cards[${i}].id`;
    if (seen.has(id)) {
      deckError(field, `${show(id)} is listed twice. Use one entry and set its qty.`);
      continue;
    }
    seen.add(id);
    const places = placesOf(id);
    if (places.length !== 1) {
      const paths = (types: readonly CardType[]) => allOf(types.map((type) => fileOf(id, type)));
      deckError(field, places.length === 0
        ? `no card has the ID ${show(id)}. Looked for ${paths(TYPES)}.`
        : `${show(id)} has ${NUMBERS[places.length]} files, ${paths(places)}. Keep one.`);
      continue;
    }
    const card = await loadCard(id, places[0]);
    if (card) cards.set(id, card);
  }

  /** Each file is read and its mistakes reported once, even if a magic weapon and the deck both need it. */
  function readCard(id: string, type: CardType): Promise<CardRead> {
    const file = fileOf(id, type);
    const read = reads.get(file) ?? checkFile(id, type);
    reads.set(file, read);
    return read;
  }

  async function checkFile(id: string, type: CardType): Promise<CardRead> {
    const file = fileOf(id, type);
    const cardError = (field: string, message: string) => cardErrors.push({ file, field, message });
    const read = await readJson(join(folder, file));
    if ("reason" in read) {
      cardError("", read.reason);
      return {};
    }
    const { value: card, problems } = checkCard(read.data);
    for (const { field, message } of problems) cardError(field, message);
    if (!isData(read.data)) return {};

    const raw = read.data;
    if (isId(raw.id) && raw.id !== id) cardError("id", `${show(raw.id)} must match the file name, ${show(id)}.`);
    if (isOneOf(TYPES, raw.type) && raw.type !== type) {
      cardError("type", `${show(raw.type)} must be ${show(type)} in ${FOLDERS[type]}.`);
    }
    if (isOneOf(EDITIONS, raw.edition) && isOneOf(EDITIONS, data.edition) && raw.edition !== data.edition) {
      cardError("edition", `this is a ${raw.edition} card, but the deck is ${data.edition}. Use one edition.`);
    }
    return { card, raw };
  }

  /** A card that the deck names, with its base weapon if it has one. Only these cards need art. */
  async function loadCard(id: string, type: CardType): Promise<Card | undefined> {
    const file = fileOf(id, type);
    const { card, raw } = await readCard(id, type);
    if (!raw) return undefined;
    const base = raw.type === "magic-item" && raw.category === "weapon" ? raw.baseWeapon : undefined;
    if (isId(base)) {
      if (files.weapon.has(`${base}.json`)) {
        const { card: weapon } = await readCard(base, "weapon");
        if (card?.type === "magic-item" && weapon?.type === "weapon") card.base = weapon;
      } else {
        cardErrors.push({ file, field: "baseWeapon", message: `no weapon has the ID ${show(base)}. Looked for ${fileOf(base, "weapon")}.` });
      }
    }
    if (raw.art === undefined || typeof raw.art === "string") {
      const art = await findPicture(raw.art?.trim(), folder);
      if ("path" in art) artPaths.set(id, art.path);
      else warnings.push({ file, field: "art", message: `${art.reason}, so the front shows the type icon and "${artLabel(type)}" instead.` });
    }
    return card;
  }

  for (const [i, id] of asList(isData(data.character) ? data.character.proficientWeapons : undefined).entries()) {
    if (isId(id) && !files.weapon.has(`${id}.json`)) {
      const hint = files["magic-item"].has(`${id}.json`) ? " For a magic weapon, use its base weapon's ID." : "";
      deckError(`character.proficientWeapons[${i}]`, `no weapon has the ID ${show(id)}. Looked for ${fileOf(id, "weapon")}.${hint}`);
    }
  }

  if (data.fill === true && (data.character === undefined || isData(data.character))) {
    const neededBy = new Map<string, Set<string>>();
    for (const card of cards.values()) {
      for (const field of missingFields(card, data.character ?? {})) {
        neededBy.set(field, (neededBy.get(field) ?? new Set()).add(card.name));
      }
    }
    for (const [field, names] of neededBy) {
      deckError(`character.${field}`, `missing. A filled deck needs it for ${[...names].join(", ")}.`);
    }
  }

  const errors = [...deckErrors, ...cardErrors];
  if (deck === undefined || errors.length > 0) return { cards: [], warnings, errors };
  const deckCards = deck.cards.map(({ id, qty }) => {
    const card = cards.get(id)!;
    return { card, qty, file: fileOf(id, card.type), art: artPaths.get(id) };
  });
  return { deck, cards: deckCards, backArt, warnings, errors };
}
