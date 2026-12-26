import { basename, extname } from "node:path";
import { parseArgs } from "node:util";
import type { PrintSettings } from "./render.ts";

const OPTIONS = {
  deck: { type: "string" },
  calibrate: { type: "boolean" },
  paper: { type: "string" },
  flip: { type: "string" },
  size: { type: "string" },
  "back-dx": { type: "string" },
  "back-dy": { type: "string" },
  "backs-order": { type: "string" },
  out: { type: "string" },
} as const;

type Name = keyof typeof OPTIONS;

const MAX_OFFSET = 5;

/** Without a `deck`, the calibration deck is made. */
export type Options = PrintSettings & { deck?: string; out: string };

const HELP = Object.keys(OPTIONS)
  .map((name) => `--${name}`)
  .join(", ");

function isKnown(name: string): name is Name {
  return Object.hasOwn(OPTIONS, name);
}

/** Checked as soon as it is read, because "--deck --paper a4" takes "--paper" as the path. */
function checkDeckPath(value: string): void {
  if (value === "" || value.startsWith("--")) {
    throw new Error("--deck needs the path of a deck file, such as decks/test-cards.json.");
  }
}

/** Reads the values given, before checking what they mean. */
function readArguments(args: string[]) {
  // Not strict, because strict mode rejects "--back-dy -0.5". The checks are made here instead.
  const { tokens } = parseArgs({ args, options: OPTIONS, strict: false, allowPositionals: true, tokens: true });
  const values = new Map<Name, string>();
  for (const token of tokens) {
    if (token.kind !== "option" || !isKnown(token.name)) {
      const given = token.kind === "positional" ? token.value : token.kind === "option" ? token.rawName : "--";
      throw new Error(`Unknown argument ${given}. The options are ${HELP}.`);
    }
    if (values.has(token.name)) throw new Error(`${token.rawName} was given twice. Use it once.`);
    if (token.name === "calibrate" && token.value !== undefined) {
      throw new Error("--calibrate doesn't take a value.");
    }
    if (token.name === "deck") checkDeckPath(token.value ?? "");
    values.set(token.name, token.value ?? "");
  }
  return values;
}

function readOut(value: string): string {
  if (!value.endsWith(".pdf") || basename(value) === ".pdf") {
    throw new Error(`--out was "${value}", but must be a file path ending in .pdf.`);
  }
  return value;
}

function readChoice<T extends string>(option: string, value: string, choices: readonly T[]): T {
  const choice = choices.find((item) => item === value);
  if (choice === undefined) throw new Error(`${option} was "${value}", but must be ${choices.join(" or ")}.`);
  return choice;
}

function readOffset(option: string, value: string): number {
  const offset = Number(value);
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(value) || Math.abs(offset) > MAX_OFFSET) {
    throw new Error(`${option} was "${value}", but must be a number of millimetres from -5 to 5, such as -0.5.`);
  }
  return offset;
}

export function parseOptions(args: string[]): Options {
  const values = readArguments(args);
  const settings: PrintSettings = {
    paper: readChoice("--paper", values.get("paper") ?? "a4", ["a4", "letter"]),
    flip: readChoice("--flip", values.get("flip") ?? "long", ["long", "short"]),
    size: readChoice("--size", values.get("size") ?? "standard", ["standard", "mini"]),
    backDx: readOffset("--back-dx", values.get("back-dx") ?? "0"),
    backDy: readOffset("--back-dy", values.get("back-dy") ?? "0"),
    backsOrder: readChoice("--backs-order", values.get("backs-order") ?? "same", ["same", "reverse"]),
  };
  const givenOut = values.get("out");
  const out = givenOut === undefined ? undefined : readOut(givenOut);
  const deck = values.get("deck");
  if ((deck === undefined) !== values.has("calibrate")) {
    throw new Error("Use either --deck with a deck file, or --calibrate to make the test deck.");
  }
  const name = deck === undefined ? "calibration" : basename(deck, extname(deck));
  return { ...settings, deck, out: out ?? `out/${name}.pdf` };
}
