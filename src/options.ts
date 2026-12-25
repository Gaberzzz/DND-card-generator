import { basename } from "node:path";
import { parseArgs } from "node:util";

const OPTIONS = {
  calibrate: { type: "boolean" },
  out: { type: "string" },
  deck: { type: "string" },
} as const;

type Name = keyof typeof OPTIONS;

export const DEFAULTS = {
  out: "out/calibration.pdf",
};
export type Options = typeof DEFAULTS;

const HELP = Object.keys(OPTIONS)
  .filter((name) => name !== "deck")
  .map((name) => `--${name}`)
  .join(", ");

function isKnown(name: string): name is Name {
  return Object.hasOwn(OPTIONS, name);
}

/** Reads the values given, before checking what they mean. */
function readArguments(args: string[]) {
  // Not strict, because strict mode rejects "--back-dy -0.5". The checks are made here instead.
  const { tokens } = parseArgs({ args, options: OPTIONS, strict: false, allowPositionals: true, tokens: true });
  if (tokens.some((token) => token.kind === "option" && token.name === "deck")) {
    throw new Error("--deck: deck files aren't supported yet. Use --calibrate to make the test deck.");
  }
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

export function parseOptions(args: string[]): Options {
  const values = readArguments(args);
  const out = readOut(values.get("out") ?? DEFAULTS.out);
  if (!values.has("calibrate")) throw new Error("Add --calibrate to make the test deck.");
  return { out };
}
