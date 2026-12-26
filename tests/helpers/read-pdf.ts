import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

const MM = 25.4 / 72;

export type Point = { x: number; y: number };
/** `x` and `y` are the middle of the baseline. `angle` is clockwise degrees, and `size` the font size. */
export type PdfText = Point & { text: string; angle: number; size: number; width: number };
export type Box = Point & { width: number; height: number };
/** `colour` and `width` are the outline's, in millimetres. */
export type PdfLine = { points: Point[]; closed: boolean; colour?: string; width?: number };
/** `x` and `y` are the centre, and `width` goes to the outside of the outline. */
export type PdfCircle = Point & { width: number };
export type PdfPage = {
  width: number;
  height: number;
  texts: PdfText[];
  lines: PdfLine[];
  circles: PdfCircle[];
  fills: (Box & { colour: string })[];
  /** Every stroked shape, with its outline colour and width in millimetres. */
  strokes: (Box & { colour: string; outline: number })[];
  /** Stroked shapes with curves that aren't circles. */
  curves: Box[];
  /** Where each run of text starts, at its baseline, and the colour it is drawn in. */
  textColours: (Point & { colour: string })[];
  /** `shape` is width divided by height in pixels, and `first` and `last` are the grey levels of two opposite corners. `visible` is the part inside any clipping boxes. */
  pictures: (Box & { visible: Box; angle: number; shape: number; first: number; last: number })[];
  /** Where the parchment texture is drawn, kept apart from `pictures`. It is the only 570 × 820 px picture. */
  textures: Box[];
};

/** The size of assets/frame/texture.png, in pixels. */
const TEXTURE = { width: 570, height: 820 };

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

/** Reads the text, shapes and pictures on each page, in millimetres from the top left corner. */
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
      texts.push({ ...middle, text: item.str, angle, size: size * MM, width: item.width * MM });
    }

    const lines: PdfLine[] = [];
    const operators = await page.getOperatorList();
    const circles: PdfCircle[] = [];
    const fills: PdfPage["fills"] = [];
    type Drawn = PdfPage["pictures"][number] & { texture: boolean };
    const waiting: Promise<Drawn>[] = [];
    const stroked: PdfPage["strokes"] = [];
    const curves: Box[] = [];
    const textColours: PdfPage["textColours"] = [];
    type State = { matrix: Matrix; colour: string; stroke: string; line: number; clip?: Box };
    const saved: State[] = [];
    let state: State = { matrix: [1, 0, 0, 1, 0, 0], colour: "#000000", stroke: "#000000", line: 1 };
    const boxOf = ([x1, y1, x2, y2]: number[]): Box => {
      const { matrix: m } = state;
      const corners = [[x1, y1], [x2, y1], [x1, y2], [x2, y2]].map(([x, y]) =>
        toPage(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]));
      return bounds({ points: corners, closed: true });
    };
    let clipping = false;
    operators.fnArray.forEach((operator: number, i: number) => {
      const args = operators.argsArray[i];
      if (operator === pdfjs.OPS.save) saved.push({ ...state });
      else if (operator === pdfjs.OPS.restore) state = saved.pop() ?? state;
      else if (operator === pdfjs.OPS.transform) state.matrix = multiply(state.matrix, Array.from(args));
      else if (operator === pdfjs.OPS.setFillRGBColor) state.colour = String(args[0]);
      else if (operator === pdfjs.OPS.setStrokeRGBColor) state.stroke = String(args[0]);
      else if (operator === pdfjs.OPS.setTextMatrix) {
        const { matrix: m } = state;
        const [x, y] = [args[0][4], args[0][5]];
        textColours.push({ ...toPage(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]), colour: state.colour });
      }
      else if (operator === pdfjs.OPS.setGState) {
        for (const [name, value] of args[0]) if (name === "LW") state.line = value;
      }
      else if (operator === pdfjs.OPS.clip || operator === pdfjs.OPS.eoClip) clipping = true;
      else if (operator === pdfjs.OPS.paintImageXObject) {
        const store = String(args[0]).startsWith("g_") ? page.commonObjs : page.objs;
        const box = boxOf([0, 0, 1, 1]);
        const visible = overlap(box, state.clip);
        const angle = (Math.round((-Math.atan2(state.matrix[1], state.matrix[0]) * 180) / Math.PI) + 360) % 360;
        type Pixels = { width: number; height: number; data: Uint8Array };
        waiting.push(new Promise((done) => store.get(args[0], ({ width, height, data }: Pixels) => {
          const channels = data.length / (width * height);
          const texture = width === TEXTURE.width && height === TEXTURE.height;
          done({ ...box, visible, angle, shape: width / height, first: data[0], last: data[data.length - channels], texture });
        })));
      }
      else if (operator === pdfjs.OPS.constructPath) {
        const strokes: number[] = [pdfjs.OPS.stroke, pdfjs.OPS.closeStroke];
        const path = args[1][0];
        // The path after a clip is the clipping box.
        if (clipping && args[2]) state.clip = overlap(boxOf(Array.from(args[2])), state.clip);
        clipping = false;
        if (!path) return;
        if (args[0] === pdfjs.OPS.fill || args[0] === pdfjs.OPS.eoFill) fills.push({ ...boxOf(Array.from(args[2])), colour: state.colour });
        if (!strokes.includes(args[0])) return;
        const { matrix } = state;
        // Path data is a flat list: 0 x y is a move, 1 x y a line and 4 a close.
        const values = Array.from(path as Float32Array);
        let line: PdfLine | undefined;
        const box = boxOf(Array.from(args[2]));
        const outline = state.line * Math.hypot(matrix[0], matrix[1]) * MM;
        stroked.push({ ...box, colour: state.stroke, outline });
        if (hasCurve(values)) {
          const { x, y, width, height } = box;
          // Only a round shape the size of a circle to write in counts as one.
          if (Math.abs(width - height) < 0.2 && width > 8) circles.push({ x: x + width / 2, y: y + height / 2, width: width + outline });
          else curves.push(box);
          return;
        }
        for (let at = 0; at < values.length; ) {
          const step = values[at++];
          if (step === 0 || step === 1) {
            const [x, y] = [values[at++], values[at++]];
            if (step === 0) lines.push((line = { points: [], closed: false, colour: state.stroke, width: outline }));
            line!.points.push(
              toPage(matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5]),
            );
          } else if (step === 4) line!.closed = true;
          else throw new Error(`Unexpected curve in a page made of straight lines (${step})`);
        }
      }
    });
    pages.push({ width: (right - left) * MM, height: (top - bottom) * MM, texts, lines, circles, fills, strokes: stroked, curves, textColours, ...splitPictures(await Promise.all(waiting)) });
  }
  await task.destroy();
  return pages;
}

function overlap(a: Box, b: Box = a): Box {
  const [x, y] = [Math.max(a.x, b.x), Math.max(a.y, b.y)];
  const width = Math.min(a.x + a.width, b.x + b.width) - x;
  return { x, y, width, height: Math.min(a.y + a.height, b.y + b.height) - y };
}

/** Path data is a flat list of steps, and each kind of step has its own number of values. */
function hasCurve(values: number[]): boolean {
  const lengths = [2, 2, 6, 4, 0];
  for (let at = 0; at < values.length; at += 1 + lengths[values[at]]) if (values[at] === 2 || values[at] === 3) return true;
  return false;
}

export function bounds(line: PdfLine): Box {
  const xs = line.points.map((point) => point.x);
  const ys = line.points.map((point) => point.y);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

function splitPictures(drawn: (PdfPage["pictures"][number] & { texture: boolean })[]) {
  return {
    pictures: drawn.filter(({ texture }) => !texture).map(({ texture: _, ...picture }) => picture),
    textures: drawn.filter(({ texture }) => texture).map(({ x, y, width, height }) => ({ x, y, width, height })),
  };
}
