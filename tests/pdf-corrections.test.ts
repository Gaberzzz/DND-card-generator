import assert from "node:assert/strict";
import { test } from "node:test";
import { renderPdfs } from "../src/render.ts";
import { checkPage, checkSamePage, label, near } from "./helpers/check-page.ts";
import { readPdf } from "./helpers/read-pdf.ts";

const FIRST = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const SECOND = FIRST.map((number) => number + 9);

test("short-edge flip puts box 1's back at bottom left, upside down", async () => {
  const one = await readPdf((await renderPdfs(1, { flip: "short" })).backs);
  checkPage(one[0], { side: "back", flip: "short", boxes: [1] });
  const two = await readPdf((await renderPdfs(18, { flip: "short" })).combined);
  checkPage(two[0], { side: "front", flip: "short", boxes: FIRST });
  checkPage(two[1], { side: "back", flip: "short", boxes: FIRST });
  checkPage(two[2], { side: "front", flip: "short", boxes: SECOND });
  checkPage(two[3], { side: "back", flip: "short", boxes: SECOND });
});

test("offsets move everything on backs and nothing on fronts", async () => {
  const [plain, moved] = await Promise.all(
    [{}, { backDx: 1.5, backDy: -0.5 }].map(async (settings) =>
      readPdf((await renderPdfs(18, settings, { calibration: true })).combined),
    ),
  );
  for (const i of [0, 2]) checkSamePage(moved[i], plain[i]);
  for (const i of [1, 3]) {
    assert.equal(moved[i].lines.length, plain[i].lines.length);
    assert.equal(moved[i].texts.length, plain[i].texts.length);
    moved[i].lines.forEach((line, n) =>
      line.points.forEach((point, p) => {
        near(point.x - plain[i].lines[n].points[p].x, 1.5, 0.05, "line moved right");
        near(point.y - plain[i].lines[n].points[p].y, -0.5, 0.05, "line moved up");
      }),
    );
    moved[i].texts.forEach((text, n) => {
      assert.equal(text.text, plain[i].texts[n].text);
      near(text.x - plain[i].texts[n].x, 1.5, 0.05, `"${text.text}" moved right`);
      near(text.y - plain[i].texts[n].y, -0.5, 0.05, `"${text.text}" moved up`);
    });
  }
});

test("a 0.1 mm offset isn't rounded away", async () => {
  const read = async (backDx: number) => (await readPdf((await renderPdfs(1, { backDx })).backs))[0];
  const [plain, moved] = [await read(0), await read(0.1)];
  near(moved.lines[0].points[0].x - plain.lines[0].points[0].x, 0.1, 0.01, "line moved right");
});

test("reversed backs order changes only the order of the backs file", async () => {
  const same = await renderPdfs(18);
  const reversed = await renderPdfs(18, { backsOrder: "reverse" });
  const pages = async (data: Uint8Array) => readPdf(data);
  const [backs, reversedBacks] = [await pages(same.backs), await pages(reversed.backs)];
  assert.deepEqual(reversedBacks.map((page) => label(page).text), ["Sheet 2 back", "Sheet 1 back"]);
  checkSamePage(reversedBacks[0], backs[1]);
  checkSamePage(reversedBacks[1], backs[0]);
  for (const file of ["fronts", "combined"] as const) {
    const [a, b] = [await pages(same[file]), await pages(reversed[file])];
    assert.equal(a.length, b.length);
    a.forEach((page, i) => checkSamePage(page, b[i]));
  }
});

test("one sheet is the same in either backs order", async () => {
  const [same, reversed] = [await renderPdfs(4), await renderPdfs(4, { backsOrder: "reverse" })];
  const [a, b] = [await readPdf(same.backs), await readPdf(reversed.backs)];
  assert.equal(b.length, 1);
  checkSamePage(a[0], b[0]);
});

test("short flip, offset and reversed order work together on a part-filled sheet", async () => {
  const settings = { flip: "short", backDx: -5, backDy: 5, backsOrder: "reverse" } as const;
  const backs = await readPdf((await renderPdfs(10, settings)).backs);
  const expected = { side: "back", flip: "short", dx: -5, dy: 5 } as const;
  checkPage(backs[0], { ...expected, boxes: [10] });
  checkPage(backs[1], { ...expected, boxes: FIRST });
});
