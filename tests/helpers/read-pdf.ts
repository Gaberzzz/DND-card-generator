import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

const MM = 25.4 / 72;

export type Point = { x: number; y: number };
/** `x` and `y` are the middle of the baseline. `angle` is clockwise degrees, and `size` the font size. */
export type PdfText = Point & { text: string; angle: number; size: number };
export type PdfLine = { points: Point[]; closed: boolean };
export type PdfPage = { width: number; height: number; texts: PdfText[]; lines: PdfLine[] };

type Matrix = number[];

function multiply(a: Matrix, b: Matrix): Matrix {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

/** Reads the text and stroked straight lines on each page, in millimetres from the top left corner. */
export async function readPdf(data: Uint8Array): Promise<PdfPage[]> {
  const task = pdfjs.getDocument({ data: new Uint8Array(data), verbosity: 0 });
  const file = await task.promise;
  const pages: PdfPage[] = [];
  for (let number = 1; number <= file.numPages; number++) {
    const page = await file.getPage(number);
    const [left, bottom, right, top] = page.view;
    const toPage = (x: number, y: number): Point => ({ x: (x - left) * MM, y: (top - y) * MM });

    const texts: PdfText[] = [];
    for (const item of (await page.getTextContent()).items) {
      if (!("str" in item) || item.str.trim() === "") continue;
      const [a, b, , , e, f] = item.transform as Matrix;
      const size = Math.hypot(a, b);
      const middle = toPage(e + ((a / size) * item.width) / 2, f + ((b / size) * item.width) / 2);
      const angle = (Math.round((-Math.atan2(b, a) * 180) / Math.PI) + 360) % 360;
      texts.push({ ...middle, text: item.str, angle, size: size * MM });
    }

    const lines: PdfLine[] = [];
    const operators = await page.getOperatorList();
    const saved: Matrix[] = [];
    let matrix: Matrix = [1, 0, 0, 1, 0, 0];
    operators.fnArray.forEach((operator: number, i: number) => {
      const args = operators.argsArray[i];
      if (operator === pdfjs.OPS.save) saved.push(matrix);
      else if (operator === pdfjs.OPS.restore) matrix = saved.pop() ?? matrix;
      else if (operator === pdfjs.OPS.transform) matrix = multiply(matrix, Array.from(args));
      else if (operator === pdfjs.OPS.constructPath) {
        const strokes: number[] = [pdfjs.OPS.stroke, pdfjs.OPS.closeStroke];
        const path = args[1][0];
        if (!strokes.includes(args[0]) || !path) return;
        // Path data is a flat list: 0 x y is a move, 1 x y a line and 4 a close.
        const values = Array.from(path as Float32Array);
        let line: PdfLine | undefined;
        for (let at = 0; at < values.length; ) {
          const step = values[at++];
          if (step === 0 || step === 1) {
            const [x, y] = [values[at++], values[at++]];
            if (step === 0) lines.push((line = { points: [], closed: false }));
            line!.points.push(
              toPage(matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5]),
            );
          } else if (step === 4) line!.closed = true;
          else throw new Error(`Unexpected curve in a page made of straight lines (${step})`);
        }
      }
    });
    pages.push({ width: (right - left) * MM, height: (top - bottom) * MM, texts, lines });
  }
  await task.destroy();
  return pages;
}

export function bounds(line: PdfLine) {
  const xs = line.points.map((point) => point.x);
  const ys = line.points.map((point) => point.y);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
