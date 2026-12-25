import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { outputPaths, saveAll } from "../src/output.ts";

async function setup(t: TestContext) {
  const folder = await mkdtemp(join(tmpdir(), "cards-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const paths = Object.values(outputPaths(join(folder, "prints", "test.pdf")));
  const files = paths.map((path, i) => ({ path, data: Buffer.from(`new ${i}`) }));
  return { prints: join(folder, "prints"), paths, files };
}

test("split files add a suffix before the extension", () => {
  assert.deepEqual(outputPaths("prints/test.pdf"), {
    fronts: "prints/test-fronts.pdf",
    backs: "prints/test-backs.pdf",
    combined: "prints/test.pdf",
  });
});

test("folders are created, and earlier files are replaced", async (t) => {
  const { prints, paths, files } = await setup(t);
  await saveAll(files);
  await saveAll(files.map((file) => ({ ...file, data: Buffer.from("newer") })));
  for (const path of paths) assert.equal(await readFile(path, "utf8"), "newer");
  assert.equal((await readdir(prints)).length, 3);
});

test("a target that is a folder is an error, and nothing is saved", async (t) => {
  const { prints, paths, files } = await setup(t);
  await mkdir(paths[1], { recursive: true });
  await assert.rejects(saveAll(files), (error: Error) => error.message.includes(paths[1]));
  assert.deepEqual(await readdir(prints), ["test-backs.pdf"]);
});

for (const earlier of [true, false]) {
  for (const failAt of [0, 1, 2]) {
    test(`file ${failAt + 1} can't be saved, ${earlier ? "with" : "without"} earlier files`, async (t) => {
      const { prints, paths, files } = await setup(t);
      if (earlier) {
        await mkdir(prints);
        for (const [i, path] of paths.entries()) await writeFile(path, `old ${i}`);
      }
      const failingRename = async (from: string, to: string) => {
        if (to === paths[failAt] && (await readFile(from, "utf8")).startsWith("new")) {
          throw new Error("file is busy");
        }
        await rename(from, to);
      };
      await assert.rejects(saveAll(files, failingRename), (error: Error) =>
        error.message.includes(paths[failAt]) && error.message.includes("file is busy"));
      assert.equal((await readdir(prints)).length, earlier ? 3 : 0);
      if (earlier) {
        for (const [i, path] of paths.entries()) assert.equal(await readFile(path, "utf8"), `old ${i}`);
      }
    });
  }
}

test("an earlier file that can't be moved aside keeps the old set", async (t) => {
  const { prints, paths, files } = await setup(t);
  await mkdir(prints);
  for (const [i, path] of paths.entries()) await writeFile(path, `old ${i}`);
  const failingRename = async (from: string, to: string) => {
    if (from === paths[1]) throw new Error("file is open");
    await rename(from, to);
  };
  await assert.rejects(saveAll(files, failingRename), (error: Error) => error.message.includes(paths[1]));
  assert.equal((await readdir(prints)).length, 3);
  for (const [i, path] of paths.entries()) assert.equal(await readFile(path, "utf8"), `old ${i}`);
});
