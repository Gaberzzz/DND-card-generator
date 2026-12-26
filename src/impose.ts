// All placement and mirroring lives here. Lengths are millimetres, measured from the page's top left
// corner. Rows, columns and slots count from 0; sheets and boxes count from 1.

export type Paper = "a4" | "letter";
export type Flip = "long" | "short";
export type Point = { x: number; y: number };
export type Position = Point & { rotate: 0 | 180 };
export type Sheet = { number: number; boxes: number[] };

/** How cards are laid out on a sheet. Every size is the standard card scaled evenly. */
export type Size = "standard" | "mini";
export const LAYOUTS: Record<Size, { columns: number; rows: number; scale: number }> = {
  standard: { columns: 3, rows: 3, scale: 1 },
  mini: { columns: 3, rows: 4, scale: 0.75 },
};

/** The standard card, which the templates draw in. A mini card is this, scaled. */
export const CARD = { width: 63, height: 88 };
export const PAPERS: Record<Paper, { width: number; height: number }> = {
  a4: { width: 210, height: 297 },
  letter: { width: 215.9, height: 279.4 },
};

/** The card as printed. */
export function cardSize(size: Size = "standard") {
  const { scale } = LAYOUTS[size];
  return { width: CARD.width * scale, height: CARD.height * scale };
}

export function gridSize(size: Size = "standard") {
  const { columns, rows } = LAYOUTS[size];
  const card = cardSize(size);
  return { width: columns * card.width, height: rows * card.height };
}

export function perSheet(size: Size = "standard"): number {
  const { columns, rows } = LAYOUTS[size];
  return columns * rows;
}

export function margins(paper: Paper, size: Size = "standard") {
  const { width, height } = PAPERS[paper];
  const grid = gridSize(size);
  return { side: (width - grid.width) / 2, top: (height - grid.height) / 2 };
}

export function sheetCount(cards: number, size: Size = "standard"): number {
  return Math.ceil(cards / perSheet(size));
}

export function splitSheets(count: number, size: Size = "standard"): Sheet[] {
  if (!Number.isInteger(count) || count < 1) throw new Error("A deck needs at least one box.");
  const each = perSheet(size);
  const boxes = Array.from({ length: count }, (_, i) => i + 1);
  return Array.from({ length: sheetCount(count, size) }, (_, i) => ({
    number: i + 1,
    boxes: boxes.slice(i * each, (i + 1) * each),
  }));
}

function place(row: number, col: number, rotate: 0 | 180, paper: Paper, size: Size): Position {
  const { side, top } = margins(paper, size);
  const card = cardSize(size);
  return { x: side + col * card.width, y: top + row * card.height, rotate };
}

export function frontPosition(slot: number, paper: Paper, size: Size = "standard"): Position {
  const { columns } = LAYOUTS[size];
  return place(Math.floor(slot / columns), slot % columns, 0, paper, size);
}

/** Where the back of a front slot goes, as seen on the back page. */
export function backPosition(slot: number, paper: Paper, flip: Flip, size: Size = "standard"): Position {
  const { columns, rows } = LAYOUTS[size];
  const row = Math.floor(slot / columns);
  const col = slot % columns;
  return flip === "long"
    ? place(row, columns - 1 - col, 0, paper, size)
    : place(rows - 1 - row, col, 180, paper, size);
}

/** The point on the back page that is directly behind a point on the front page. */
export function throughPaper(point: Point, paper: Paper, flip: Flip): Point {
  const { width, height } = PAPERS[paper];
  return flip === "long" ? { x: width - point.x, y: point.y } : { x: point.x, y: height - point.y };
}
