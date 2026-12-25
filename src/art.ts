// Reads card pictures. Whether a picture is complete, and its size, is checked in the browser.

import { readFile } from "node:fs/promises";

/** The format from a file's first bytes, because its extension can be wrong. */
function formatOf(data: Buffer): "png" | "jpeg" | "webp" | undefined {
  const starts = (text: string, at = 0) => data.toString("latin1", at, at + text.length) === text;
  if (starts("\x89PNG\r\n\x1a\n")) return "png";
  if (starts("\xff\xd8\xff")) return "jpeg";
  if (starts("RIFF") && starts("WEBP", 8)) return "webp";
  return undefined;
}

/** The picture as a data URL, or nothing if it can't be read or is in another format. */
export async function readPicture(path: string): Promise<string | undefined> {
  const data = await readFile(path).catch(() => undefined);
  const format = data && formatOf(data);
  return format && `data:image/${format};base64,${data.toString("base64")}`;
}
