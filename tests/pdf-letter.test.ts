import assert from "node:assert/strict";
import { test } from "node:test";
import { renderPdfs } from "../src/render.ts";
import { checkMargins, checkPage } from "./helpers/check-page.ts";
import { readPdf } from "./helpers/read-pdf.ts";

for (const flip of ["long", "short"] as const) {
  for (const count of [1, 10, 18]) {
    test(`${count} boxes on US Letter, ${flip} edge`, async () => {
      const calibration = count === 18;
      const pdfs = await renderPdfs(count, { paper: "letter", flip }, { calibration });
      const numbers = Array.from({ length: count }, (_, i) => i + 1);
      const sheets = Math.ceil(count / 9);
      for (const [file, sides] of [
        [pdfs.fronts, ["front"]],
        [pdfs.backs, ["back"]],
        [pdfs.combined, ["front", "back"]],
      ] as const) {
        const pages = await readPdf(file);
        assert.equal(pages.length, sheets * sides.length);
        pages.forEach((page, i) => {
          const side = sides[i % sides.length];
          const sheet = Math.floor(i / sides.length);
          checkPage(page, { paper: "letter", flip, side, boxes: numbers.slice(sheet * 9, sheet * 9 + 9) });
          checkMargins(page, "letter", side);
        });
      }
    });
  }
}
