import { sheetCount } from "./impose.ts";
import { loadDeck } from "./load.ts";
import type { Problem } from "./load.ts";
import { parseOptions } from "./options.ts";
import { outputPaths, saveAll } from "./output.ts";
import { renderPdfs } from "./render.ts";
import type { PrintSettings } from "./render.ts";

const CALIBRATION_BOXES = 18;

async function makeCalibrationDeck(out: string, settings: PrintSettings): Promise<void> {
  const paths = outputPaths(out);
  const pdfs = await renderPdfs(CALIBRATION_BOXES, settings, { calibration: true });
  for (const warning of pdfs.warnings) console.error(`Warning: ${warning}`);
  await saveAll([
    { path: paths.fronts, data: pdfs.fronts },
    { path: paths.backs, data: pdfs.backs },
    { path: paths.combined, data: pdfs.combined },
  ]);
  console.log(`Saved:
  ${paths.fronts}
  ${paths.backs}
  ${paths.combined}
Print at 100% scale or "Actual size", never "Fit to page".`);
}

const line = ({ file, field, message }: Problem) => [file, field, message].filter(Boolean).join(": ");
const counted = (count: number, thing: string) => `${count} ${thing}${count === 1 ? "" : "s"}`;

async function checkDeck(path: string): Promise<void> {
  const { deck, cards, warnings, errors } = await loadDeck(path);
  for (const warning of warnings) console.error(`Warning: ${line(warning)}`);
  for (const error of errors) console.error(`Error: ${line(error)}`);
  if (deck === undefined) {
    process.exitCode = 1;
    return;
  }
  const total = cards.reduce((sum, { qty }) => sum + qty, 0);
  console.log(`${deck.name} is valid.
${cards.map(({ card, qty }) => `  ${qty} × ${card.name}`).join("\n")}
${counted(total, "card")} on ${counted(sheetCount(total), "sheet")}. Printing cards isn't available yet, so no PDFs were made.`);
}

async function main(): Promise<void> {
  const { deck, out, ...settings } = parseOptions(process.argv.slice(2));
  if (deck !== undefined) await checkDeck(deck);
  else await makeCalibrationDeck(out, settings);
}

main().catch((error: unknown) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
