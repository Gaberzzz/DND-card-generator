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

test("--calibrate takes no value", () => {
  rejects(["--calibrate=yes"], "--calibrate");
});

test("exactly one of --deck and --calibrate is required", () => {
  for (const args of [[], ["--out", "a.pdf"], ["--calibrate", "--deck", "a.json"], ["--deck=a.json", "--calibrate"]]) {
    rejects(args, "--deck", "--calibrate");
  }
});

test("--deck takes a path", () => {
  assert.equal(parseOptions(["--deck", "decks/a.json"]).deck, "decks/a.json");
  assert.equal(parseOptions(["--deck=decks/a.json", "--out", "a.pdf"]).out, "a.pdf");
  assert.equal(parseOptions(["--deck", "decks/a.json"]).out, "out/a.pdf");
  assert.equal(parseOptions(["--deck", "decks/my.deck"]).out, "out/my.pdf");
  assert.equal(parseOptions(["--deck", "decks/a"]).out, "out/a.pdf");
  assert.equal(parseOptions(["--calibrate"]).deck, undefined);
  for (const args of [["--deck"], ["--deck="], ["--deck", "--paper", "a4"]]) rejects(args, "--deck", "path");
  rejects(["--deck", "a.json", "--deck", "b.json"], "--deck", "twice");
});

test("print options are checked with --deck too", () => {
  rejects(["--deck", "a.json", "--paper", "a5"], "--paper", "a5");
  rejects(["--deck", "a.json", "--back-dx", "9"], "--back-dx", "-5 to 5");
  rejects(["--deck", "a.json", "--out", "a.txt"], "--out", ".pdf");
});

test("unknown options and stray arguments list the options", () => {
  for (const stray of ["--colour", "-p", "poster"]) rejects(["--calibrate", stray], stray, "--deck", "--calibrate", "--out");
});

test("an option can't be given twice", () => {
  rejects(["--calibrate", "--out", "a.pdf", "--out", "b.pdf"], "--out", "twice");
  rejects(["--calibrate", "--calibrate"], "--calibrate", "twice");
});

test("print settings default to long edge, no offset and the same order", () => {
  const { flip, backDx, backDy, backsOrder } = parseOptions(["--calibrate"]);
  assert.deepEqual({ flip, backDx, backDy, backsOrder }, { flip: "long", backDx: 0, backDy: 0, backsOrder: "same" });
});

test("--flip and --backs-order accept only their own values", () => {
  assert.equal(parseOptions(["--calibrate", "--flip", "short"]).flip, "short");
  assert.equal(parseOptions(["--calibrate", "--flip", "long"]).flip, "long");
  assert.equal(parseOptions(["--calibrate", "--backs-order", "reverse"]).backsOrder, "reverse");
  assert.equal(parseOptions(["--calibrate", "--backs-order", "same"]).backsOrder, "same");
  rejects(["--calibrate", "--flip", "sideways"], "--flip", "sideways", "long", "short");
  rejects(["--calibrate", "--flip", "Long"], "--flip", "Long", "long", "short");
  rejects(["--calibrate", "--flip"], "--flip", "long", "short");
  rejects(["--calibrate", "--backs-order", "last"], "--backs-order", "last", "same", "reverse");
});

test("offsets take plain decimals from -5 to 5", () => {
  for (const [value, expected] of [["-5", -5], ["5", 5], ["0.1", 0.1], [".5", 0.5], ["-1.5", -1.5], ["-.5", -0.5]] as const) {
    assert.equal(parseOptions(["--calibrate", "--back-dx", value]).backDx, expected);
    assert.equal(parseOptions([`--back-dy=${value}`, "--calibrate"]).backDy, expected);
  }
  for (const option of ["--back-dx", "--back-dy"]) {
    for (const value of ["5.1", "-5.01", "1,5", "1e0", "NaN", "", " ", "2mm", "."]) {
      rejects(["--calibrate", option, value], option, `"${value}"`, "-5 to 5");
    }
    rejects(["--calibrate", option], option, "-5 to 5");
    rejects([option, "--calibrate"], option, "-5 to 5");
  }
});

test("--paper accepts a4 and letter", () => {
  assert.equal(parseOptions(["--calibrate"]).paper, "a4");
  assert.equal(parseOptions(["--calibrate", "--paper", "a4"]).paper, "a4");
  assert.equal(parseOptions(["--calibrate", "--paper", "letter"]).paper, "letter");
  for (const paper of ["a5", "A4", ""]) rejects(["--calibrate", "--paper", paper], "--paper", `"${paper}"`, "a4", "letter");
});

test("--size accepts standard and mini, with standard by default", () => {
  assert.equal(parseOptions(["--calibrate"]).size, "standard");
  assert.equal(parseOptions(["--calibrate", "--size", "mini"]).size, "mini");
  assert.equal(parseOptions(["--calibrate", "--size", "standard"]).size, "standard");
  assert.equal(parseOptions(["--deck", "decks/test-cards.json", "--size=mini"]).size, "mini");
  for (const size of ["huge", "Mini"]) rejects(["--calibrate", "--size", size], "--size", `"${size}"`, "standard or mini");
  rejects(["--calibrate", "--size"], "--size", "standard or mini");
  rejects(["--calibrate", "--size", "mini", "--size", "mini"], "--size", "twice");
});
