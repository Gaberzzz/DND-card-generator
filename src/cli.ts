import { icons } from "./icons.ts";
import { perSheet, sheetCount } from "./impose.ts";
import { loadDeck } from "./load.ts";
import type { Problem } from "./load.ts";
import { parseOptions } from "./options.ts";
import { outputPaths, saveAll } from "./output.ts";
import { renderCards, renderPdfs } from "./render.ts";
import type { Pdfs, PrintSettings } from "./render.ts";

/** Saves the three PDFs, and returns the text that says so. */
async function savePdfs(out: string, pdfs: Pdfs): Promise<string> {
  const paths = outputPaths(out);
  await saveAll([
    { path: paths.fronts, data: pdfs.fronts },
    { path: paths.backs, data: pdfs.backs },
    { path: paths.combined, data: pdfs.combined },
  ]);
  return `Saved:
  ${paths.fronts}
  ${paths.backs}
  ${paths.combined}
Print at 100% scale or "Actual size", never "Fit to page".`;
}

async function makeCalibrationDeck(out: string, settings: PrintSettings): Promise<void> {
  // The calibration deck is two full sheets.
  const pdfs = await renderPdfs(2 * perSheet(settings.size), settings, { calibration: true });
  for (const warning of pdfs.warnings) console.error(`Warning: ${warning}`);
  console.log(await savePdfs(out, pdfs));
}

const line = ({ file, field, message }: Problem) => [file, field, message].filter(Boolean).join(": ");
const counted = (count: number, thing: string) => `${count} ${thing}${count === 1 ? "" : "s"}`;

function report(warnings: Problem[], errors: Problem[]): void {
  for (const warning of warnings) console.error(`Warning: ${line(warning)}`);
  for (const error of errors) console.error(`Error: ${line(error)}`);
  if (errors.length > 0) process.exitCode = 1;
}

async function printDeck(path: string, out: string, settings: PrintSettings): Promise<void> {
  const { deck, cards, backArt, warnings, errors } = await loadDeck(path);
  if (deck === undefined) return report(warnings, errors);

  const printed = await renderCards(cards, settings, backArt, deck.fill ? (deck.character ?? {}) : undefined).catch((error: unknown) => {
    report(warnings, []);
    throw error;
  });
  // Warnings that aren't about a card come first. Sorting keeps the order of the rest.
  const place = ({ file }: Problem) => cards.findIndex((entry) => entry.file === file);
  report([...warnings, ...printed.warnings].sort((a, b) => place(a) - place(b)), printed.errors);
  if (printed.pdfs === undefined) return;

  const saved = await savePdfs(out, printed.pdfs);
  const total = cards.reduce((sum, { qty }) => sum + qty, 0);
  console.log(`${deck.name} is valid.
${cards.map(({ card, qty }) => `  ${qty} × ${card.name}`).join("\n")}
${counted(total, "card")} on ${counted(sheetCount(total, settings.size), "sheet")}.
${saved}
Before you print cards for use, check that the calibration deck lines up on your printer.`);
}

async function main(): Promise<void> {
  const { deck, out, ...settings } = parseOptions(process.argv.slice(2));
  // A broken icon is a fault in the tool's own files, so every run stops before a deck is read.
  icons();
  if (deck !== undefined) await printDeck(deck, out, settings);
  else await makeCalibrationDeck(out, settings);
}

main().catch((error: unknown) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
