import assert from "node:assert/strict";
import { test } from "node:test";
import { CARD, PAPERS, backPosition, frontPosition, margins, sheetCount, splitSheets, throughPaper } from "../src/impose.ts";
import type { Flip, Paper, Position } from "../src/impose.ts";

const SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

function near(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should be ${expected}`);
}

function centre(position: Position) {
  return { x: position.x + CARD.width / 2, y: position.y + CARD.height / 2 };
}

function checkThroughPaper(paper: Paper, flip: Flip) {
  for (const slot of SLOTS) {
    const point = throughPaper(centre(frontPosition(slot, paper)), paper, flip);
    const back = centre(backPosition(slot, paper, flip));
    near(point.x, back.x);
    near(point.y, back.y);
  }
}

test("A4 grid is centred, and fronts fill left to right, then down", () => {
  for (const slot of SLOTS) {
    const position = frontPosition(slot, "a4");
    near(position.x, 10.5 + 63 * (slot % 3));
    near(position.y, 16.5 + 88 * Math.floor(slot / 3));
    assert.equal(position.rotate, 0);
  }
});

test("long-edge backs mirror the column and stay upright", () => {
  for (const slot of SLOTS) {
    const position = backPosition(slot, "a4", "long");
    near(position.x, 10.5 + 63 * (2 - (slot % 3)));
    near(position.y, 16.5 + 88 * Math.floor(slot / 3));
    assert.equal(position.rotate, 0);
  }
  checkThroughPaper("a4", "long");
  assert.deepEqual(throughPaper({ x: 10, y: 20 }, "a4", "long"), { x: 200, y: 20 });
});

test("boxes split into sheets of nine", () => {
  const sizes = (count: number) => splitSheets(count).map((sheet) => sheet.boxes.length);
  assert.deepEqual(sizes(1), [1]);
  assert.deepEqual(sizes(9), [9]);
  assert.deepEqual(sizes(10), [9, 1]);
  assert.deepEqual(sizes(18), [9, 9]);
  assert.deepEqual(splitSheets(10)[1], { number: 2, boxes: [10] });
});

test("a deck needs at least one box", () => {
  for (const count of [0, -1, 1.5]) assert.throws(() => splitSheets(count), /at least one box/);
});

test("short-edge backs mirror the row and turn upside down", () => {
  for (const slot of SLOTS) {
    const position = backPosition(slot, "a4", "short");
    near(position.x, 10.5 + 63 * (slot % 3));
    near(position.y, 16.5 + 88 * (2 - Math.floor(slot / 3)));
    assert.equal(position.rotate, 180);
  }
  checkThroughPaper("a4", "short");
  assert.deepEqual(throughPaper({ x: 10, y: 20 }, "a4", "short"), { x: 10, y: 277 });
});

test("the grid is centred on US Letter, and backs still match", () => {
  near(frontPosition(0, "letter").x, 13.45);
  near(frontPosition(0, "letter").y, 7.7);
  checkThroughPaper("letter", "long");
  checkThroughPaper("letter", "short");
});

test("sheetCount works without listing every card", () => {
  assert.deepEqual([1, 9, 10, 18].map((count) => sheetCount(count)), [1, 1, 2, 2]);
  assert.equal(sheetCount(1_000_000_000), 111_111_112);
});

const MINI_SLOTS = Array.from({ length: 16 }, (_, slot) => slot);

test("mini cards fill a centred 4 × 4 grid, left to right, then down", () => {
  for (const slot of MINI_SLOTS) {
    const position = frontPosition(slot, "a4", "mini");
    near(position.x, 10.5 + 47.25 * (slot % 4));
    near(position.y, 16.5 + 66 * Math.floor(slot / 4));
    assert.equal(position.rotate, 0);
  }
  const [a4, letter] = [margins("a4", "mini"), margins("letter", "mini")];
  near(a4.side, 10.5);
  near(a4.top, 16.5);
  near(letter.side, 13.45);
  near(letter.top, 7.7);
});

test("mini sheets hold sixteen cards", () => {
  assert.deepEqual([1, 16, 17, 32, 900].map((count) => sheetCount(count, "mini")), [1, 1, 2, 2, 57]);
  assert.deepEqual(splitSheets(17, "mini"), [
    { number: 1, boxes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] },
    { number: 2, boxes: [17] },
  ]);
});

test("mini backs are behind their fronts, with four columns and four rows", () => {
  const middle = (position: Position) => ({ x: position.x + 47.25 / 2, y: position.y + 33 });
  for (const paper of ["a4", "letter"] as const) {
    for (const flip of ["long", "short"] as const) {
      for (const slot of MINI_SLOTS) {
        const point = throughPaper(middle(frontPosition(slot, paper, "mini")), paper, flip);
        const back = backPosition(slot, paper, flip, "mini");
        near(point.x, middle(back).x);
        near(point.y, middle(back).y);
        assert.equal(back.rotate, flip === "long" ? 0 : 180);
      }
    }
  }
  const top = margins("a4", "mini");
  assert.deepEqual(backPosition(0, "a4", "long", "mini"), { x: top.side + 3 * 47.25, y: top.top, rotate: 0 });
  assert.deepEqual(backPosition(0, "a4", "short", "mini"), { x: top.side, y: top.top + 3 * 66, rotate: 180 });
  near(backPosition(5, "a4", "short", "mini").y, top.top + 2 * 66);
  near(backPosition(5, "a4", "long", "mini").x, top.side + 2 * 47.25);
});
