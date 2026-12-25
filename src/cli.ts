import { parseOptions } from "./options.ts";
import { outputPaths, saveAll } from "./output.ts";
import { renderPdfs } from "./render.ts";

const CALIBRATION_BOXES = 18;

async function main(): Promise<void> {
  const { out, ...settings } = parseOptions(process.argv.slice(2));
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

main().catch((error: unknown) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
