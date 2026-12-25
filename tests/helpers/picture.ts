import { chromium } from "playwright";

/** Makes pictures that go from black to white along their longer side, with the installed browser, so no picture files or libraries are needed. */
export async function makePictures(wanted: { type: "png" | "jpeg" | "webp"; width: number; height: number }[]) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const pictures: Buffer[] = [];
    for (const picture of wanted) {
      const url = await page.evaluate(({ type, width, height }) => {
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [width, height];
        const context = canvas.getContext("2d")!;
        const shade = height > width ? context.createLinearGradient(0, 0, 0, height) : context.createLinearGradient(0, 0, width, 0);
        shade.addColorStop(0, "#000");
        shade.addColorStop(1, "#fff");
        context.fillStyle = shade;
        context.fillRect(0, 0, width, height);
        return canvas.toDataURL(`image/${type}`);
      }, picture);
      if (!url.startsWith(`data:image/${picture.type};`)) throw new Error(`The browser can't make ${picture.type}`);
      pictures.push(Buffer.from(url.split(",")[1], "base64"));
    }
    return pictures;
  } finally {
    await browser.close();
  }
}
