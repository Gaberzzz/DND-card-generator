import assert from "node:assert/strict";
import { test } from "node:test";
import { parseOptions } from "../src/options.ts";

function rejects(args: string[], ...parts: string[]) {
  assert.throws(
    () => parseOptions(args),
    (error: Error) => {
      for (const part of parts) assert.ok(error.message.includes(part), `"${error.message}" should include "${part}"`);
      return true;
    },
  );
}

test("--calibrate alone uses the default output path", () => {
  assert.equal(parseOptions(["--calibrate"]).out, "out/calibration.pdf");
});

test("--out takes a path ending in .pdf", () => {
  assert.equal(parseOptions(["--calibrate", "--out", "prints/test.pdf"]).out, "prints/test.pdf");
  assert.equal(parseOptions(["--out=prints/test.pdf", "--calibrate"]).out, "prints/test.pdf");
  for (const out of ["prints/test", "test.txt", ".pdf", "prints/.pdf"]) {
    rejects(["--calibrate", "--out", out], "--out", out, ".pdf");
  }
  rejects(["--calibrate", "--out"], "--out", ".pdf");
  rejects(["--calibrate", "--out="], "--out", ".pdf");
  rejects(["--out", "--calibrate"], "--out", ".pdf");
});

test("--calibrate is required and takes no value", () => {
  rejects([], "--calibrate");
  rejects(["--out", "a.pdf"], "--calibrate");
  rejects(["--calibrate=yes"], "--calibrate");
});

test("--deck isn't supported yet", () => {
  for (const args of [["--deck", "a.json"], ["--calibrate", "--deck", "a.json"], ["--deck"]]) {
    rejects(args, "--deck", "aren't supported yet", "--calibrate");
  }
});

test("unknown options and stray arguments list the options", () => {
  for (const stray of ["--colour", "-p", "poster"]) rejects(["--calibrate", stray], stray, "--calibrate", "--out");
});

test("an option can't be given twice", () => {
  rejects(["--calibrate", "--out", "a.pdf", "--out", "b.pdf"], "--out", "twice");
  rejects(["--calibrate", "--calibrate"], "--calibrate", "twice");
});
