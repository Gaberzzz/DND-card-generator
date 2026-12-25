import assert from "node:assert/strict";
import { test } from "node:test";
import { CARD, PAPERS, backPosition, frontPosition, sheetCount, splitSheets, throughPaper } from "../src/impose.ts";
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
  assert.deepEqual([1, 9, 10, 18].map(sheetCount), [1, 1, 2, 2]);
  assert.equal(sheetCount(1_000_000_000), 111_111_112);
});
