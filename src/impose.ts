// All placement and mirroring lives here. Lengths are millimetres, measured from the page's top left
// corner. Rows, columns and slots count from 0; sheets and boxes count from 1.

export type Paper = "a4" | "letter";
export type Flip = "long" | "short";
export type Point = { x: number; y: number };
export type Position = Point & { rotate: 0 | 180 };
export type Sheet = { number: number; boxes: number[] };

const COLUMNS = 3;
const ROWS = 3;
const PER_SHEET = COLUMNS * ROWS;

export const CARD = { width: 63, height: 88 };
export const GRID = { width: COLUMNS * CARD.width, height: ROWS * CARD.height };
export const PAPERS: Record<Paper, { width: number; height: number }> = {
  a4: { width: 210, height: 297 },
  letter: { width: 215.9, height: 279.4 },
};

export function margins(paper: Paper) {
  const { width, height } = PAPERS[paper];
  return { side: (width - GRID.width) / 2, top: (height - GRID.height) / 2 };
}

export function sheetCount(cards: number): number {
  return Math.ceil(cards / PER_SHEET);
}

export function splitSheets(count: number): Sheet[] {
  if (!Number.isInteger(count) || count < 1) throw new Error("A deck needs at least one box.");
  const boxes = Array.from({ length: count }, (_, i) => i + 1);
  return Array.from({ length: sheetCount(count) }, (_, i) => ({
    number: i + 1,
    boxes: boxes.slice(i * PER_SHEET, (i + 1) * PER_SHEET),
  }));
}

function place(row: number, col: number, rotate: 0 | 180, paper: Paper): Position {
  const { side, top } = margins(paper);
  return { x: side + col * CARD.width, y: top + row * CARD.height, rotate };
}

export function frontPosition(slot: number, paper: Paper): Position {
  return place(Math.floor(slot / COLUMNS), slot % COLUMNS, 0, paper);
}

/** Where the back of a front slot goes, as seen on the back page. */
export function backPosition(slot: number, paper: Paper, flip: Flip): Position {
  const row = Math.floor(slot / COLUMNS);
  const col = slot % COLUMNS;
  return flip === "long" ? place(row, COLUMNS - 1 - col, 0, paper) : place(ROWS - 1 - row, col, 180, paper);
}

/** The point on the back page that is directly behind a point on the front page. */
export function throughPaper(point: Point, paper: Paper, flip: Flip): Point {
  const { width, height } = PAPERS[paper];
  return flip === "long" ? { x: width - point.x, y: point.y } : { x: point.x, y: height - point.y };
}
