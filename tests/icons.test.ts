import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, writeFile, cp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ICON_FOLDER, ICON_NAMES, loadIcons } from "../src/icons.ts";

test("every icon is there, follows the rules, and differs from the others", async () => {
  const files = (await readdir(ICON_FOLDER)).toSorted();
  assert.deepEqual(files, ICON_NAMES.map((name) => `${name}.svg`).toSorted());
  const icons = loadIcons();
  assert.equal(new Set(Object.values(icons)).size, ICON_NAMES.length, "no two icons are the same");
  for (const name of ICON_NAMES) {
    const text = await readFile(join(ICON_FOLDER, `${name}.svg`), "utf8");
    assert.match(text, /viewBox="0 0 24 24"/, name);
  }
});

test("a broken icon stops the run, naming the file and the rule", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "icons-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const broken = async (name: string, text: string | undefined, pattern: RegExp) => {
    await cp(ICON_FOLDER, folder, { recursive: true });
    const path = join(folder, `${name}.svg`);
    if (text === undefined) await rm(path);
    else await writeFile(path, text);
    assert.throws(() => loadIcons(folder), (error: Error) => {
      assert.match(error.message, new RegExp(`^assets/icons/${name}\\.svg: `));
      assert.match(error.message, pattern);
      assert.match(error.message, /Fix the icon, then try again\.$/);
      return true;
    });
  };
  const svg = (inside: string, box = "0 0 24 24", extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"${extra}>${inside}</svg>`;
  const shape = '<path d="M0 0H24V24Z"/>';
  await broken("evocation", undefined, /not found/);
  await broken("evocation", "not a picture", /one <svg> element/);
  await broken("ritual", svg(shape, "0 0 32 32"), /view box/);
  await broken("ritual", svg('<text x="1" y="9">A</text>'), /<text>/);
  await broken("ritual", svg('<image width="24" height="24"/>'), /<image>/);
  await broken("ritual", svg('<use width="24"/>'), /<use>/);
  await broken("ritual", svg('<path href="#x" d="M0 0Z"/>'), /href/);
  await broken("ritual", svg(shape, undefined, ' style="color: red"'), /style/);
  await broken("ritual", svg('<path style="fill: red" d="M0 0Z"/>'), /style/);
  await broken("ritual", svg("<script>alert(1)</script>"), /<script>/);
  await broken("ritual", svg('<path onclick="go()" d="M0 0Z"/>'), /onclick/);
  await broken("ritual", svg('<path fill="#000" d="M0 0Z"/>'), /fill="#000"/);
  await broken("ritual", svg('<path stroke="red" d="M0 0Z"/>'), /stroke="red"/);
  await broken("ritual", svg(`${shape}loose words`), /text/);
});
