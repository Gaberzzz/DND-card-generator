import { CARD, GRID, PAPERS, backPosition, frontPosition, margins } from "./impose.ts";
import type { Flip, Paper, Sheet } from "./impose.ts";

export type Side = "front" | "back";
export type PageSettings = { paper: Paper; flip: Flip };

const POINT = 25.4 / 72;
const SMALL_TEXT = 7 * POINT;
const DRIFT_ALLOWANCE = 3;
const CUT_MARK = 3;

function line(...points: [number, number][]): string {
  return `<path d="M${points.map(([x, y]) => `${x} ${y}`).join("L")}"/>`;
}

function rectangle(x: number, y: number, width: number, height: number): string {
  return `<path d="M${x} ${y}h${width}v${height}h${-width}Z"/>`;
}

function text(x: number, y: number, size: number, content: string): string {
  return `<text x="${x}" y="${y}" font-size="${size}">${content}</text>`;
}

function drawBox(number: number, side: Side): string {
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

function drawCutMarks(paper: Paper): string {
  const { side, top } = margins(paper);
  const [right, bottom] = [side + GRID.width, top + GRID.height];
  const marks: string[] = [];
  for (let x = side; x < right + 1; x += CARD.width) {
    marks.push(line([x, top - CUT_MARK], [x, top]), line([x, bottom], [x, bottom + CUT_MARK]));
  }
  for (let y = top; y < bottom + 1; y += CARD.height) {
    marks.push(line([side - CUT_MARK, y], [side, y]), line([right, y], [right + CUT_MARK, y]));
  }
  return marks.join("");
}

/** The arrow follows the page, not the box it sits in, so it isn't rotated with short-edge backs. */
function drawArrow(paper: Paper): string {
  const x = PAPERS[paper].width / 2;
  const y = margins(paper).top + 8;
  return (
    line([x, y + 14], [x, y]) +
    line([x - 4, y + 5], [x, y], [x + 4, y + 5]) +
    text(x, y + 18, SMALL_TEXT, "Top of page")
  );
}

/** Draws one page as an SVG measured in millimetres. */
export function drawPage(sheet: Sheet, side: Side, settings: PageSettings, { calibration = false } = {}): string {
  const { paper, flip } = settings;
  const { width, height } = PAPERS[paper];
  const boxes = sheet.boxes.map((number, slot) => {
    const { x, y, rotate } = side === "front" ? frontPosition(slot, paper) : backPosition(slot, paper, flip);
    const turn = rotate === 0 ? "" : ` rotate(${rotate} ${CARD.width / 2} ${CARD.height / 2})`;
    return `<g transform="translate(${x} ${y})${turn}">${drawBox(number, side)}</g>`;
  });
  const content = [
    ...boxes,
    text(width / 2, margins(paper).top - 0.8, SMALL_TEXT, `Sheet ${sheet.number} ${side}`),
    side === "front" ? drawCutMarks(paper) : "",
    calibration ? drawArrow(paper) : "",
  ].join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${content}</svg>`;
}
