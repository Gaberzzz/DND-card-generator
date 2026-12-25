import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export type OutputFile = { path: string; data: Uint8Array };

/** `out` must end in ".pdf". */
export function outputPaths(out: string) {
  const base = out.slice(0, -".pdf".length);
  const extension = out.slice(-".pdf".length);
  return { fronts: `${base}-fronts${extension}`, backs: `${base}-backs${extension}`, combined: out };
}

async function fileExists(path: string): Promise<boolean> {
  const info = await stat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return undefined;
    throw error;
  });
  if (info?.isDirectory()) throw new Error("a folder has this name");
  return info !== undefined;
}

/** Saves every file or none. Earlier files are only replaced once all the new ones are written. */
export async function saveAll(
  files: OutputFile[],
  renameFile: (from: string, to: string) => Promise<void> = rename,
): Promise<void> {
  const steps = files.map(({ path, data }) => ({
    path,
    data,
    fresh: `${path}.${process.pid}.new.tmp`,
    earlier: `${path}.${process.pid}.old.tmp`,
    movedAside: false,
    saved: false,
  }));
  let current = steps[0];
  try {
    for (current of steps) {
      await mkdir(dirname(current.path), { recursive: true });
      await fileExists(current.path);
      await writeFile(current.fresh, current.data);
    }
    for (current of steps) {
      if (await fileExists(current.path)) {
        await renameFile(current.path, current.earlier);
        current.movedAside = true;
      }
    }
    for (current of steps) {
      await renameFile(current.fresh, current.path);
      current.saved = true;
    }
  } catch (error) {
    const problems = [`Can't save ${current.path}: ${(error as Error).message}`];
    for (const step of steps) {
      try {
        await rm(step.fresh, { force: true });
        if (step.saved) await rm(step.path, { force: true });
        if (step.movedAside) await rename(step.earlier, step.path);
      } catch (undoError) {
        problems.push(`Can't restore ${step.path}: ${(undoError as Error).message}`);
      }
    }
    throw new Error(problems.join("\n"));
  }
  // The new set is complete, so a leftover copy of an old file isn't a failure.
  for (const step of steps) await rm(step.earlier, { force: true }).catch(() => {});
}
