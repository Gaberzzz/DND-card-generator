import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import type { Browser } from "playwright";
import { PAPERS, splitSheets } from "./impose.ts";
import type { Paper } from "./impose.ts";
import { drawPage } from "./pages.ts";
import type { PageSettings } from "./pages.ts";

/** The version that the pinned Playwright release installs. Update both together. */
export const LOCKED_CHROMIUM = "153.0.8010.12";

const FONT = "@fontsource/alegreya-sans/files/alegreya-sans-latin-700-normal.woff2";

/** `backsOrder` affects the backs file only. */
export type PrintSettings = PageSettings & { backsOrder: "same" | "reverse" };

const DEFAULT_SETTINGS: PrintSettings = { paper: "a4", flip: "long", backDx: 0, backDy: 0, backsOrder: "same" };

async function launch(): Promise<Browser> {
  try {
    return await chromium.launch();
  } catch (error) {
    if ((error as Error).message.includes("Executable doesn't exist")) {
      throw new Error("Chromium isn't installed. Run: npx playwright install chromium");
    }
    throw error;
  }
}

function buildDocument(pages: string[], paper: Paper, font: string): string {
  const { width, height } = PAPERS[paper];
  return `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: "Card Sans"; font-weight: 700; src: url(data:font/woff2;base64,${font}) format("woff2"); }
@page { size: ${width}mm ${height}mm; margin: 0; }
body { margin: 0; }
svg { display: block; width: ${width}mm; height: ${height}mm; overflow: hidden; break-after: page; }
svg:last-child { break-after: auto; }
path { fill: none; stroke: #000; stroke-width: 0.2; }
text { font-family: "Card Sans"; font-weight: 700; font-variant-numeric: lining-nums; text-anchor: middle; }
</style>${pages.join("")}`;
}

/** Makes the three PDFs in memory. Every page is drawn once, so the files can't disagree. */
export async function renderPdfs(
  boxCount: number,
  changes: Partial<PrintSettings> = {},
  { calibration = false } = {},
) {
  const settings = { ...DEFAULT_SETTINGS, ...changes };
  const sheets = splitSheets(boxCount);
  const fronts = sheets.map((sheet) => drawPage(sheet, "front", settings, { calibration }));
  const backs = sheets.map((sheet) => drawPage(sheet, "back", settings, { calibration }));
  const combined = fronts.flatMap((front, i) => [front, backs[i]]);
  const font = await readFile(fileURLToPath(import.meta.resolve(FONT)), "base64");

  const browser = await launch();
  try {
    const page = await (await browser.newContext({ offline: true })).newPage();
    const print = async (pages: string[]) => {
      await page.setContent(buildDocument(pages, settings.paper, font));
      // Passed as text because it runs in the browser, where the DOM types this project leaves out exist.
      const loaded = await page.evaluate(
        `document.fonts.load('700 10px "Card Sans"').then((fonts) => fonts.length === 1, () => false)`,
      );
      if (!loaded) throw new Error("The Alegreya Sans font didn't load. Run npm ci, then try again.");
      return page.pdf({ preferCSSPageSize: true, printBackground: true });
    };
    const version = browser.version();
    return {
      fronts: await print(fronts),
      backs: await print(settings.backsOrder === "reverse" ? backs.toReversed() : backs),
      combined: await print(combined),
      warnings:
        version === LOCKED_CHROMIUM
          ? []
          : [`Chromium is version ${version}, not the locked ${LOCKED_CHROMIUM}, so cards may look slightly different.`],
    };
  } finally {
    await browser.close();
  }
}
