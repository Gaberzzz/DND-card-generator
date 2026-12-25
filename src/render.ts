import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { checkText } from "./fit.ts";
import { describeFront } from "./front.ts";
import { PAPERS, splitSheets } from "./impose.ts";
import type { Paper } from "./impose.ts";
import type { DeckCard, Problem } from "./load.ts";
import { drawBox, drawPage } from "./pages.ts";
import type { PageSettings } from "./pages.ts";
import { drawFront, drawPlaceholderBack } from "./templates/card.ts";

/** The version that the pinned Playwright release installs. Update both together. */
export const LOCKED_CHROMIUM = "153.0.8010.12";

type Font = { family: "Card Sans" | "Card Name"; weight: 400 | 700; file: string };
const SANS_BOLD: Font = { family: "Card Sans", weight: 700, file: "@fontsource/alegreya-sans/files/alegreya-sans-latin-700-normal.woff2" };
const CARD_FONTS: Font[] = [
  SANS_BOLD,
  { family: "Card Sans", weight: 400, file: "@fontsource/alegreya-sans/files/alegreya-sans-latin-400-normal.woff2" },
  { family: "Card Name", weight: 700, file: "@fontsource/cinzel/files/cinzel-latin-700-normal.woff2" },
];

/** `backsOrder` affects the backs file only. */
export type PrintSettings = PageSettings & { backsOrder: "same" | "reverse" };
export type Pdfs = { fronts: Uint8Array; backs: Uint8Array; combined: Uint8Array };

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

/** Runs `use` with an offline page, and says if the browser isn't the locked version. */
async function withBrowser<T>(use: (page: Page) => Promise<T>): Promise<{ result: T; warnings: string[] }> {
  const browser = await launch();
  try {
    const page = await (await browser.newContext({ offline: true })).newPage();
    const result = await use(page);
    const version = browser.version();
    const warnings =
      version === LOCKED_CHROMIUM
        ? []
        : [`Chromium is version ${version}, not the locked ${LOCKED_CHROMIUM}, so cards may look slightly different.`];
    return { result, warnings };
  } finally {
    await browser.close();
  }
}

async function fontFaces(fonts: Font[]): Promise<string> {
  const faces = fonts.map(async ({ family, weight, file }) => {
    const data = await readFile(fileURLToPath(import.meta.resolve(file)), "base64");
    return `@font-face { font-family: "${family}"; font-weight: ${weight}; src: url(data:font/woff2;base64,${data}) format("woff2"); }`;
  });
  return (await Promise.all(faces)).join("\n");
}

function buildDocument(pages: string[], paper: Paper, css: string): string {
  const { width, height } = PAPERS[paper];
  return `<!doctype html><meta charset="utf-8"><style>
${css}
@page { size: ${width}mm ${height}mm; margin: 0; }
body { margin: 0; }
svg { display: block; width: ${width}mm; height: ${height}mm; overflow: hidden; break-after: page; }
svg:last-child { break-after: auto; }
path { fill: none; stroke: #000; stroke-width: 0.2; }
text { font-family: "Card Sans"; font-weight: 700; font-variant-numeric: lining-nums; text-anchor: middle; }
</style>${pages.join("")}`;
}

/** Shows a document, and stops if a font is missing, because the browser would use another one. */
async function show(page: Page, html: string, fonts: Font[]): Promise<void> {
  await page.setContent(html);
  for (const { family, weight } of fonts) {
    const loaded = await page.evaluate(
      (font) => document.fonts.load(font).then((found) => found.length === 1, () => false),
      `${weight} 10px "${family}"`,
    );
    const name = family === "Card Sans" ? "Alegreya Sans" : "Cinzel";
    if (!loaded) throw new Error(`The ${name} font didn't load. Run npm ci, then try again.`);
  }
}

type Drawing = { fronts: string[]; backs: string[]; css: string; fonts: Font[] };

/** Every page is drawn once, so the three files can't disagree. */
async function printAll(page: Page, { fronts, backs, css, fonts }: Drawing, settings: PrintSettings): Promise<Pdfs> {
  const print = async (pages: string[]) => {
    await show(page, buildDocument(pages, settings.paper, css), fonts);
    return page.pdf({ preferCSSPageSize: true, printBackground: true });
  };
  return {
    fronts: await print(fronts),
    backs: await print(settings.backsOrder === "reverse" ? backs.toReversed() : backs),
    combined: await print(fronts.flatMap((front, i) => [front, backs[i]])),
  };
}

/** Makes three PDFs of numbered boxes in memory. */
export async function renderPdfs(
  boxCount: number,
  changes: Partial<PrintSettings> = {},
  { calibration = false } = {},
) {
  const settings = { ...DEFAULT_SETTINGS, ...changes };
  const sheets = splitSheets(boxCount);
  const fonts = [SANS_BOLD];
  const drawing: Drawing = {
    fronts: sheets.map((sheet) => drawPage(sheet, "front", settings, drawBox, { calibration })),
    backs: sheets.map((sheet) => drawPage(sheet, "back", settings, drawBox, { calibration })),
    css: await fontFaces(fonts),
    fonts,
  };
  const { result, warnings } = await withBrowser((page) => printAll(page, drawing, settings));
  return { ...result, warnings };
}

/** Makes a deck's three PDFs in memory. With any error there are no `pdfs`. */
export async function renderCards(
  cards: DeckCard[],
  changes: Partial<PrintSettings> = {},
): Promise<{ pdfs?: Pdfs; warnings: Problem[]; errors: Problem[] }> {
  const settings = { ...DEFAULT_SETTINGS, ...changes };
  const sides = cards.map(({ card, file }) => ({
    front: drawFront(describeFront(card), file),
    back: drawPlaceholderBack(card.name),
  }));
  const copies = cards.flatMap(({ qty }, i) => Array<(typeof sides)[number]>(qty).fill(sides[i]));
  const sheets = splitSheets(copies.length);
  const draw = (number: number, side: "front" | "back") => copies[number - 1][side];
  const faces = await fontFaces(CARD_FONTS);
  const css = await readFile(new URL("./templates/card.css", import.meta.url), "utf8");
  const drawing: Drawing = {
    fronts: sheets.map((sheet) => drawPage(sheet, "front", settings, draw)),
    backs: sheets.map((sheet) => drawPage(sheet, "back", settings, draw)),
    css: `${faces}\n${css}`,
    fonts: CARD_FONTS,
  };
  const { result, warnings } = await withBrowser(async (page) => {
    const showFronts = () => show(page, buildDocument(drawing.fronts, settings.paper, drawing.css), CARD_FONTS);
    const errors = await checkText(page, cards, faces, showFronts);
    return errors.length > 0 ? { errors } : { errors, pdfs: await printAll(page, drawing, settings) };
  });
  return { ...result, warnings: warnings.map((message) => ({ file: "", field: "", message })) };
}
