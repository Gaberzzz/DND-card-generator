import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import type { TestContext } from "node:test";

export const DECK = "decks/test-cards.json";

/** Makes a temporary project with copies of the real cards and decks, which a test can then break. */
export async function makeProject(t: TestContext) {
  const folder = await mkdtemp(join(tmpdir(), "cards-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  for (const name of ["cards", "decks"]) await cp(resolve(name), join(folder, name), { recursive: true });

  const write = async (path: string, data: unknown) => {
    await mkdir(dirname(join(folder, path)), { recursive: true });
    await writeFile(join(folder, path), typeof data === "string" || data instanceof Uint8Array ? data : JSON.stringify(data));
  };
  const read = async (path: string) => JSON.parse(await readFile(join(folder, path), "utf8"));
  /** Changes some fields of a JSON file. `undefined` removes a field. */
  const change = async (path: string, changes: object) => write(path, { ...(await read(path)), ...changes });
  // The project has no pictures, so the two test cards that have one start without it.
  for (const id of ["longsword", "shortbow"]) await change(`cards/weapons/${id}.json`, { art: undefined });
  return { folder, read, write, change };
}
