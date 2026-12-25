import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { LOCKED_CHROMIUM, renderPdfs } from "../src/render.ts";
import { checkPage, checkSamePage } from "./helpers/check-page.ts";
import { readPdf } from "./helpers/read-pdf.ts";

for (const count of [1, 9, 10, 18]) {
  test(`${count} boxes on A4: pages, order and positions`, async () => {
    const pdfs = await renderPdfs(count);
    const fronts = await readPdf(pdfs.fronts);
    const backs = await readPdf(pdfs.backs);
    const combined = await readPdf(pdfs.combined);
    const sheets = Math.ceil(count / 9);
    assert.equal(fronts.length, sheets);
    assert.equal(backs.length, sheets);
    assert.equal(combined.length, sheets * 2);

    const numbers = Array.from({ length: count }, (_, i) => i + 1);
    for (let sheet = 0; sheet < sheets; sheet++) {
      const boxes = numbers.slice(sheet * 9, sheet * 9 + 9);
      checkPage(fronts[sheet], { side: "front", boxes });
      checkPage(backs[sheet], { side: "back", boxes });
      checkSamePage(combined[sheet * 2], fronts[sheet]);
      checkSamePage(combined[sheet * 2 + 1], backs[sheet]);
    }
  });
}

test("the locked Chromium version is the one Playwright installs", async () => {
  const list = JSON.parse(await readFile("node_modules/playwright-core/browsers.json", "utf8"));
  const chromium = list.browsers.find((browser: { name: string }) => browser.name === "chromium");
  assert.equal(LOCKED_CHROMIUM, chromium.browserVersion);
});
