import { CARD, LAYOUTS, PAPERS, backPosition, cardSize, frontPosition, gridSize, margins, throughPaper } from "./impose.ts";
import type { Flip, Paper, Point, Sheet, Size } from "./impose.ts";

export type Side = "front" | "back";
/** Draws what goes in one card position, in millimetres from its top left corner. Numbers count from 1. */
export type DrawSlot = (number: number, side: Side) => string;
/** Offsets are millimetres right and down, as seen on the back page. */
export type PageSettings = { paper: Paper; flip: Flip; size: Size; backDx: number; backDy: number };

const POINT = 25.4 / 72;
const SMALL_TEXT = 7 * POINT;
const DRIFT_ALLOWANCE = 3;
const CUT_MARK = 3;
const SCALE = 6;

function line(...points: [number, number][]): string {
  return `<path class="mark" d="M${points.map(([x, y]) => `${x} ${y}`).join("L")}"/>`;
}

function rectangle(x: number, y: number, width: number, height: number): string {
  return `<path class="mark" d="M${x} ${y}h${width}v${height}h${-width}Z"/>`;
}

function text(x: number, y: number, size: number, content: string): string {
  return `<text x="${x}" y="${y}" font-size="${size}">${content}</text>`;
}

/** A numbered box, which stands in for a card. */
export function drawBox(number: number, side: Side): string {
  const middle = CARD.width / 2;
  return [
    rectangle(0, 0, CARD.width, CARD.height),
    rectangle(
      DRIFT_ALLOWANCE,
      DRIFT_ALLOWANCE,
      CARD.width - 2 * DRIFT_ALLOWANCE,
      CARD.height - 2 * DRIFT_ALLOWANCE,
    ),
    text(middle, CARD.height / 2 + 3, 14, String(number)),
    text(middle, CARD.height / 2 + 9, 4, side),
  ].join("");
}

function drawCutMarks(paper: Paper, size: Size): string {
  const { side, top } = margins(paper, size);
  const grid = gridSize(size);
  const card = cardSize(size);
  const [right, bottom] = [side + grid.width, top + grid.height];
  const marks: string[] = [];
  for (let x = side; x < right + 1; x += card.width) {
    marks.push(line([x, top - CUT_MARK], [x, top]), line([x, bottom], [x, bottom + CUT_MARK]));
  }
  for (let y = top; y < bottom + 1; y += card.height) {
    marks.push(line([side - CUT_MARK, y], [side, y]), line([right, y], [right + CUT_MARK, y]));
  }
  return marks.join("");
}

/**
 * The arrow follows the page, not the box it sits in, so it isn't rotated with short-edge backs. It is in the
 * middle of the top box in column 1, which on a standard sheet is the middle of the page.
 */
function drawArrow(paper: Paper, size: Size): string {
  const { scale } = LAYOUTS[size];
  const x = frontPosition(1, paper, size).x + cardSize(size).width / 2;
  const y = margins(paper, size).top + 8 * scale;
  return (
    line([x, y + 14 * scale], [x, y]) +
    line([x - 4 * scale, y + 5 * scale], [x, y], [x + 4 * scale, y + 5 * scale]) +
    text(x, y + 18 * scale, SMALL_TEXT, "Top of page")
  );
}

/**
 * Front points where a hairline crosses the scale behind it. Both are inside the box in row 1, column 1,
 * which on a standard sheet is in the middle of the page. Their distance from its centre shrinks with the card.
 */
function hairlinePoints(paper: Paper, size: Size): { dx: Point; dy: Point } {
  const { x, y } = frontPosition(LAYOUTS[size].columns + 1, paper, size);
  const card = cardSize(size);
  const { scale } = LAYOUTS[size];
  const centre = { x: x + card.width / 2, y: y + card.height / 2 };
  return { dx: { x: centre.x, y: centre.y + 28 * scale }, dy: { x: centre.x - 20 * scale, y: centre.y } };
}

function drawHairlines(paper: Paper, size: Size): string {
  const { dx, dy } = hairlinePoints(paper, size);
  return line([dx.x, dx.y - 6], [dx.x, dx.y + 6]) + line([dy.x - 6, dy.y], [dy.x + 6, dy.y]);
}

/**
 * The scale value behind a front hairline is the amount to add to the offset. A back printed 1 mm too
 * far right has its zero 1 mm to the right of the hairline, so the hairline is at -1.
 */
function drawScales(paper: Paper, flip: Flip, size: Size): string {
  const points = hairlinePoints(paper, size);
  const dx = throughPaper(points.dx, paper, flip);
  const dy = throughPaper(points.dy, paper, flip);
  const parts = [
    line([dx.x - SCALE, dx.y], [dx.x + SCALE, dx.y]),
    line([dy.x, dy.y - SCALE], [dy.x, dy.y + SCALE]),
    text(dx.x, dx.y - 2, SMALL_TEXT, "Add to --back-dx"),
    text(dy.x, dy.y - SCALE - 5, SMALL_TEXT, "Add to"),
    text(dy.x, dy.y - SCALE - 2, SMALL_TEXT, "--back-dy"),
  ];
  for (let value = -SCALE; value <= SCALE; value += 0.5) {
    const length = Number.isInteger(value) ? 3 : 1.5;
    parts.push(line([dx.x + value, dx.y], [dx.x + value, dx.y + length]));
    parts.push(line([dy.x, dy.y + value], [dy.x + length, dy.y + value]));
    if (value % 3 === 0) {
      const label = value === 0 ? "0" : value < 0 ? `−${-value}` : `+${value}`;
      parts.push(text(dx.x + value, dx.y + 5.5, SMALL_TEXT, label));
      parts.push(text(dy.x + 5, dy.y + value + 0.32 * SMALL_TEXT, SMALL_TEXT, label));
    }
  }
  return parts.join("");
}

/** Draws one page as an SVG measured in millimetres. */
export function drawPage(
  sheet: Sheet,
  side: Side,
  settings: PageSettings,
  drawSlot: DrawSlot,
  { calibration = false } = {},
): string {
  const { paper, flip, size, backDx, backDy } = settings;
  const { width, height } = PAPERS[paper];
  const { scale } = LAYOUTS[size];
  const boxes = sheet.boxes.map((number, slot) => {
    const { x, y, rotate } = side === "front" ? frontPosition(slot, paper, size) : backPosition(slot, paper, flip, size);
    // Cards are drawn at standard size, so a smaller card is scaled, and turned about the standard centre.
    const shrink = scale === 1 ? "" : ` scale(${scale})`;
    const turn = rotate === 0 ? "" : ` rotate(${rotate} ${CARD.width / 2} ${CARD.height / 2})`;
    return `<g transform="translate(${x} ${y})${shrink}${turn}">${drawSlot(number, side)}</g>`;
  });
  const content = [
    ...boxes,
    text(width / 2, margins(paper, size).top - 0.8, SMALL_TEXT, `Sheet ${sheet.number} ${side}`),
    side === "front" ? drawCutMarks(paper, size) : "",
    calibration ? drawArrow(paper, size) + (side === "front" ? drawHairlines(paper, size) : drawScales(paper, flip, size)) : "",
  ].join("");
  const moved = side === "front" ? content : `<g transform="translate(${backDx} ${backDy})">${content}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${moved}</svg>`;
}
