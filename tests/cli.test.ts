import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { checkPage } from "./helpers/check-page.ts";
import { readPdf } from "./helpers/read-pdf.ts";

const CLI = resolve("src/cli.ts");

async function run(t: TestContext, args: string[], env: Record<string, string> = {}) {
  const folder = await mkdtemp(join(tmpdir(), "cards-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const result = await new Promise<{ code: unknown; stdout: string; stderr: string }>((done) => {
    execFile(process.execPath, [CLI, ...args], { cwd: folder, env: { ...process.env, ...env } }, (error, stdout, stderr) =>
      done({ code: error ? error.code : 0, stdout, stderr }));
  });
  return { ...result, folder };
}

const BOXES = [[1, 2, 3, 4, 5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15, 16, 17, 18]];

test("--calibrate saves three PDFs and says what to do next", async (t) => {
  const { code, stdout, stderr, folder } = await run(t, ["--calibrate"]);
  assert.equal(code, 0, stderr);
  assert.deepEqual((await readdir(join(folder, "out"))).sort(), [
    "calibration-backs.pdf",
    "calibration-fronts.pdf",
    "calibration.pdf",
  ]);
  for (const name of ["calibration.pdf", "calibration-fronts.pdf", "calibration-backs.pdf"]) {
    assert.ok(stdout.includes(name));
  }
  assert.match(stdout, /100%/);
  const read = async (name: string) => readPdf(await readFile(join(folder, "out", name)));
  const fronts = await read("calibration-fronts.pdf");
  const backs = await read("calibration-backs.pdf");
  assert.equal((await read("calibration.pdf")).length, 4);
  BOXES.forEach((boxes, i) => {
    checkPage(fronts[i], { side: "front", boxes });
    checkPage(backs[i], { side: "back", boxes });
  });
  assert.equal(fronts.length, 2);
});

test("a bad option saves nothing", async (t) => {
  const { code, stdout, stderr, folder } = await run(t, ["--calibrate", "--out", "test.txt"]);
  assert.equal(code, 1);
  assert.equal(stdout, "");
  assert.match(stderr, /^Error: [^\n]*--out[^\n]*\n$/);
  assert.deepEqual(await readdir(folder), []);
});

test("a missing browser names the install command", async (t) => {
  const { code, stderr, folder } = await run(t, ["--calibrate"], { PLAYWRIGHT_BROWSERS_PATH: join(tmpdir(), "no-browsers") });
  assert.equal(code, 1);
  assert.match(stderr, /^Error: .*npx playwright install chromium/);
  assert.ok(!stderr.includes("    at "), "no stack trace");
  assert.deepEqual(await readdir(folder), []);
});

test("all the corrections reach the saved files", async (t) => {
  const args = "--calibrate --flip short --back-dx 1.5 --back-dy -0.5 --backs-order reverse".split(" ");
  const { code, stderr, folder } = await run(t, args);
  assert.equal(code, 0, stderr);
  const read = async (name: string) => readPdf(await readFile(join(folder, "out", name)));
  const fronts = await read("calibration-fronts.pdf");
  const backs = await read("calibration-backs.pdf");
  BOXES.forEach((boxes, i) => {
    checkPage(fronts[i], { side: "front", boxes });
    checkPage(backs[1 - i], { side: "back", boxes, flip: "short", dx: 1.5, dy: -0.5 });
  });
});
