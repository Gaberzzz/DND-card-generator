import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cp, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { checkPage } from "./helpers/check-page.ts";
import { makePictures } from "./helpers/picture.ts";
import { DECK, makeProject } from "./helpers/project.ts";
import { readPdf } from "./helpers/read-pdf.ts";
import type { PdfPage } from "./helpers/read-pdf.ts";

const CLI = resolve("src/cli.ts");

function runIn(folder: string, args: string[], env: Record<string, string> = {}) {
  return new Promise<{ code: unknown; stdout: string; stderr: string }>((done) => {
    execFile(process.execPath, [CLI, ...args], { cwd: folder, env: { ...process.env, ...env } }, (error, stdout, stderr) =>
      done({ code: error ? error.code : 0, stdout, stderr }));
  });
}

async function run(t: TestContext, args: string[], env: Record<string, string> = {}) {
  const folder = await mkdtemp(join(tmpdir(), "cards-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  return { ...(await runIn(folder, args, env)), folder };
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

test("--deck saves three PDFs and says what they are", async (t) => {
  const { folder } = await makeProject(t);
  const { code, stdout, stderr } = await runIn(folder, ["--deck", DECK]);
  assert.equal(code, 0, stderr);
  assert.match(
    stdout,
    /Test cards.*1 × Longsword\n.*1 × Shortbow\n.*1 × Fire Bolt\n.*1 × Burning Hands\n.*1 × Cure Wounds\n.*1 × Magic Missile\n6 cards on 1 sheet\.\nSaved:\n  out\/test-cards-fronts\.pdf\n  out\/test-cards-backs\.pdf\n  out\/test-cards\.pdf\n.*100%.*\nBefore you print cards for use, check that the calibration deck lines up on your printer\.\n$/s,
  );
  assert.doesNotMatch(stdout, /placeholder|aren't ready/);
  assert.equal(stderr.match(/^Warning: cards\/.*none given.*$/gm)?.length, 6);
  assert.deepEqual((await readdir(join(folder, "out"))).sort(), ["test-cards-backs.pdf", "test-cards-fronts.pdf", "test-cards.pdf"]);
  assert.equal((await readPdf(await readFile(join(folder, "out/test-cards.pdf")))).length, 2);
});

test("--deck prints copies in deck order, and every print option works", async (t) => {
  const { folder, change } = await makeProject(t);
  await change(DECK, { cards: [{ id: "longsword", qty: 4 }, { id: "fire-bolt", qty: 6 }] });
  const args = "--paper letter --flip short --back-dx 1 --backs-order reverse --out x.pdf".split(" ");
  const { code, stdout, stderr } = await runIn(folder, ["--deck", DECK, ...args]);
  assert.equal(code, 0, stderr);
  assert.match(stdout, /4 × Longsword\n.*6 × Fire Bolt\n10 cards on 2 sheets\./);
  const read = async (name: string) => readPdf(await readFile(join(folder, name)));
  const names = (page: PdfPage) =>
    page.texts.filter((text) => /^(Longsword|Fire Bolt)$/.test(text.text)).sort((a, b) => a.y - b.y || a.x - b.x);
  const fronts = await read("x-fronts.pdf");
  const backs = await read("x-backs.pdf");
  assert.ok(Math.abs(fronts[0].width - 215.9) < 0.2);
  assert.deepEqual(fronts.map((page) => names(page).map((text) => text.text)), [
    [...Array(4).fill("Longsword"), ...Array(5).fill("Fire Bolt")], ["Fire Bolt"],
  ]);
  // Reversed, so sheet 2 comes first. Its only back is at bottom left, upside down and 1 mm to the right, so its
  // name starts 5 mm from the right.
  const [back] = names(backs[0]);
  assert.equal(names(backs[0]).length, 1);
  assert.equal(back.angle, 180);
  assert.ok(Math.abs(back.x + back.width / 2 - (13.45 + 58 + 1)) < 0.2, String(back.x));
  assert.ok(back.y > 7.7 + 2 * 88);
});

for (const [field, words, expected] of [
  ["summary", 60, /^Error: cards\/spells\/fire-bolt\.json: front text: \d+\.\d mm too tall\. Shorten summary or tip\.$/],
  ["rules", 300, /^Error: cards\/spells\/fire-bolt\.json: back rules: \d+\.\d mm too tall\. Shorten rules or scaling\.$/],
] as const) test(`--deck saves nothing if ${field} doesn't fit`, async (t) => {
  const { folder, write, change } = await makeProject(t);
  for (const name of ["test-cards", "test-cards-fronts", "test-cards-backs"]) await write(`out/${name}.pdf`, "earlier");
  await change("cards/spells/fire-bolt.json", { [field]: "Too long. ".repeat(words) });
  const before = await readdir(folder, { recursive: true });
  const { code, stdout, stderr } = await runIn(folder, ["--deck", DECK]);
  assert.equal(code, 1);
  assert.equal(stdout, "");
  const lines = stderr.trimEnd().split("\n");
  assert.ok(lines.slice(0, -1).every((line) => line.startsWith("Warning: ")), stderr);
  assert.match(lines.at(-1)!, expected);
  assert.deepEqual(await readdir(folder, { recursive: true }), before);
  for (const name of ["test-cards", "test-cards-fronts", "test-cards-backs"]) {
    assert.equal(await readFile(join(folder, `out/${name}.pdf`), "utf8"), "earlier");
  }
});

test("--deck gives all the art warnings together, in deck order", async (t) => {
  const { folder, write, change } = await makeProject(t);
  await write("bad.png", "not a picture");
  await change("cards/weapons/shortbow.json", { art: "bad.png" });
  await change("cards/spells/cure-wounds.json", { art: "none.png" });
  const { code, stderr } = await runIn(folder, ["--deck", DECK]);
  assert.equal(code, 0, stderr);
  const files = [...stderr.matchAll(/^Warning: cards\/\w+\/([\w-]+)\.json: art: /gm)].map((match) => match[1]);
  assert.deepEqual(files, ["longsword", "shortbow", "fire-bolt", "burning-hands", "cure-wounds", "magic-missile"]);
});

test("--deck uses the deck's back picture, or says why not before any card warnings", async (t) => {
  const { folder, write, change } = await makeProject(t);
  const [picture] = await makePictures([{ type: "png", width: 674, height: 969 }]);
  await write("back.png", picture);
  await change(DECK, { back: "art", backArt: "back.png" });
  const good = await runIn(folder, ["--deck", DECK]);
  assert.equal(good.code, 0, good.stderr);
  assert.doesNotMatch(good.stderr, /backArt/);
  const [page] = await readPdf(await readFile(join(folder, "out/test-cards-backs.pdf")));
  assert.equal(page.pictures.length, 6);
  await write("back.png", "not a picture");
  const bad = await runIn(folder, ["--deck", DECK]);
  assert.equal(bad.code, 0, bad.stderr);
  const lines = bad.stderr.split("\n").filter((line) => !line.includes("Chromium"));
  assert.match(lines[0], /^Warning: decks\/test-cards\.json: backArt: "back\.png" can't be read.*PNG, JPEG or WebP.*rules/);
  assert.match(lines[1], /^Warning: cards\//);
});

test("--deck names the install command if there is no browser", async (t) => {
  const { folder } = await makeProject(t);
  const { code, stdout, stderr } = await runIn(folder, ["--deck", DECK], { PLAYWRIGHT_BROWSERS_PATH: join(tmpdir(), "no-browsers") });
  assert.equal(code, 1);
  assert.equal(stdout, "");
  assert.match(stderr, /^Error: .*npx playwright install chromium/m);
});

test("--deck prints every mistake and saves nothing", async (t) => {
  const { folder, write, change } = await makeProject(t);
  await write("out/test-cards.pdf", "earlier");
  await change("cards/weapons/longsword.json", { name: undefined, tips: "a" });
  await change("cards/spells/fire-bolt.json", { level: 12 });
  const before = await readdir(folder, { recursive: true });
  const { code, stdout, stderr } = await runIn(folder, ["--deck", DECK]);
  assert.equal(code, 1);
  assert.equal(stdout, "");
  const lines = stderr.trimEnd().split("\n");
  assert.ok(lines.every((line) => /^(Error|Warning): /.test(line)), stderr);
  assert.deepEqual(lines.filter((line) => line.startsWith("Error: ")).map((line) => line.split(": ").slice(1, 3)), [
    ["cards/weapons/longsword.json", "name"],
    ["cards/weapons/longsword.json", "tips"],
    ["cards/spells/fire-bolt.json", "level"],
  ]);
  assert.match(lines.at(-1)!, /^Error: /);
  assert.deepEqual(await readdir(folder, { recursive: true }), before);
  assert.equal(await readFile(join(folder, "out/test-cards.pdf"), "utf8"), "earlier");
});

test("--deck reports a missing deck file", async (t) => {
  const { code, stderr } = await run(t, ["--deck", "none.json"]);
  assert.equal(code, 1);
  assert.equal(stderr, "Error: none.json: file not found.\n");
});

test("--deck fills in circles, and saves nothing if a number doesn't fit", async (t) => {
  const { folder, write, change } = await makeProject(t);
  const filled = await runIn(folder, ["--deck", "decks/starter-wizard.json"]);
  assert.equal(filled.code, 0, filled.stderr);
  assert.ok(!/fill/.test(filled.stderr), filled.stderr);
  assert.match(filled.stdout, /Before you print cards for use, check that the calibration deck lines up on your printer\.\n$/);

  for (const name of ["starter-wizard", "starter-wizard-fronts", "starter-wizard-backs"]) await write(`out/${name}.pdf`, "earlier");
  await change("cards/weapons/longsword.json", { rolls: [{ kind: "attack", formula: ["STR", 99990] }] });
  const before = await readdir(folder, { recursive: true });
  const { code, stdout, stderr } = await runIn(folder, ["--deck", "decks/starter-wizard.json"]);
  assert.equal(code, 1);
  assert.equal(stdout, "");
  assert.match(stderr.trimEnd().split("\n").at(-1)!,
    /^Error: cards\/weapons\/longsword\.json: front rolls: the number 99989 is \d+\.\d mm too wide for its circle\. Check formula and the deck's character\.$/);
  assert.deepEqual(await readdir(folder, { recursive: true }), before);
  assert.equal(await readFile(join(folder, "out/starter-wizard.pdf"), "utf8"), "earlier");
});

test("--deck still stops a filled deck that lacks a stat", async (t) => {
  const { folder, read, change } = await makeProject(t);
  const { character } = await read("decks/starter-wizard.json");
  await change("decks/starter-wizard.json", { character: { ...character, spellAbility: undefined } });
  const { code, stderr } = await runIn(folder, ["--deck", "decks/starter-wizard.json"]);
  assert.equal(code, 1);
  assert.match(stderr, /^Error: decks\/starter-wizard\.json: character\.spellAbility: missing\. A filled deck needs it for Fire Bolt, Burning Hands, Cure Wounds\.$/m);
});

test("a broken icon stops every run, and saves nothing", async (t) => {
  // Icons are found beside the tool's own code, so the tool is copied and one icon broken in the copy.
  const folder = await mkdtemp(join(tmpdir(), "cards-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  for (const name of ["src", "assets", "cards", "decks", "package.json"]) await cp(resolve(name), join(folder, name), { recursive: true });
  await symlink(resolve("node_modules"), join(folder, "node_modules"));
  const icon = join(folder, "assets/icons/evocation.svg");
  await writeFile(icon, (await readFile(icon, "utf8")).replace('viewBox="0 0 24 24"', 'viewBox="0 0 32 32"'));
  for (const args of [["--calibrate"], ["--deck", DECK]]) {
    const { code, stdout, stderr } = await new Promise<{ code: unknown; stdout: string; stderr: string }>((done) =>
      execFile(process.execPath, [join(folder, "src/cli.ts"), ...args], { cwd: folder }, (error, stdout, stderr) =>
        done({ code: error ? error.code : 0, stdout, stderr })));
    assert.equal(code, 1, stderr);
    assert.equal(stdout, "");
    assert.equal(stderr, 'Error: assets/icons/evocation.svg: the view box must be "0 0 24 24". Fix the icon, then try again.\n');
    await assert.rejects(readdir(join(folder, "out")));
  }
});

test("--size mini makes a two-sheet calibration deck and counts sheets of sixteen", async (t) => {
  const { code, stderr, folder } = await run(t, ["--calibrate", "--size", "mini"]);
  assert.equal(code, 0, stderr);
  const read = async (name: string) => (await readPdf(await readFile(join(folder, "out", name)))).length;
  assert.deepEqual([await read("calibration-fronts.pdf"), await read("calibration-backs.pdf"), await read("calibration.pdf")], [2, 2, 4]);

  const project = await makeProject(t);
  const deck = JSON.parse(await readFile(join(project.folder, DECK), "utf8"));
  deck.cards[0].qty = 12;
  await writeFile(join(project.folder, "decks/seventeen.json"), JSON.stringify(deck));
  const mini = await runIn(project.folder, ["--deck", "decks/seventeen.json", "--size", "mini"]);
  assert.equal(mini.code, 0, mini.stderr);
  assert.match(mini.stdout, /\n17 cards on 2 sheets\.\n/);
});

test("a bad --size saves nothing", async (t) => {
  const { code, stdout, stderr, folder } = await run(t, ["--calibrate", "--size", "huge"]);
  assert.equal(code, 1);
  assert.equal(stdout, "");
  assert.match(stderr, /^Error: [^\n]*--size[^\n]*"huge"[^\n]*standard or mini[^\n]*\n$/);
  assert.deepEqual(await readdir(folder), []);
});

test("--deck prints a new magic item from its file alone, and explains mistakes in it", async (t) => {
  const { folder, read, write, change } = await makeProject(t);
  const file = "cards/magic-items/frost-wand.json";
  const wand = { ...(await read("cards/magic-items/wand-of-fireballs.json")), id: "frost-wand", name: "Frost Wand" };
  await write(file, wand);
  await write("mine.json", { name: "Mine", edition: "2024", cards: [{ id: "frost-wand" }] });
  const good = await runIn(folder, ["--deck", "mine.json"]);
  assert.equal(good.code, 0, good.stderr);
  const [front] = await readPdf(await readFile(join(folder, "out/mine-fronts.pdf")));
  assert.ok(front.texts.some(({ text }) => text === "Frost Wand"));
  await rm(join(folder, "out"), { recursive: true });

  const weapon = { category: "weapon", range: undefined, baseWeapon: "longswrd" };
  for (const [changes, message] of [
    [{ rarity: "epic" }, 'rarity: "epic" isn\'t accepted. Use one of common, uncommon, rare, very rare, legendary, artifact.'],
    [weapon, 'baseWeapon: no weapon has the ID "longswrd". Looked for cards/weapons/longswrd.json.'],
    [{ singleUse: true }, "singleUse: can't be true with charges. Keep one."],
  ] as const) {
    await write(file, wand);
    await change(file, changes);
    const bad = await runIn(folder, ["--deck", "mine.json"]);
    assert.equal(bad.code, 1);
    assert.deepEqual(bad.stderr.split("\n").filter((line) => line.startsWith("Error")), [`Error: ${file}: ${message}`]);
    await assert.rejects(readdir(join(folder, "out")));
  }
});

test("--deck prints a new feat from its file alone, and explains mistakes in it", async (t) => {
  const { folder, read, write, change } = await makeProject(t);
  const file = "cards/feats/quick.json";
  const sword = "cards/weapons/longsword.json";
  const originals = [[file, { ...(await read("cards/feats/alert.json")), id: "quick", name: "Quick Feet" }], [sword, await read(sword)]] as const;
  for (const [path, data] of originals) await write(path, data);
  await write("mine.json", { name: "Mine", edition: "2024", cards: [{ id: "quick" }, { id: "longsword" }] });
  const good = await runIn(folder, ["--deck", "mine.json"]);
  assert.equal(good.code, 0, good.stderr);
  const [front] = await readPdf(await readFile(join(folder, "out/mine-fronts.pdf")));
  assert.ok(front.texts.some(({ text }) => text === "Quick Feet"));
  await rm(join(folder, "out"), { recursive: true });

  const named = { rolls: [{ kind: "named", heading: "Initiative", dice: "1d20" }] };
  for (const [path, changes, message] of [
    [file, { category: "racial" }, /^category: "racial" isn't accepted\. Use one of origin, general, fighting style, epic boon\.$/],
    [file, { prerequisite: undefined }, /^prerequisite: missing\. Use text that isn't blank, or null if it has none\.$/],
    [sword, named, /^rolls\[0\]\.kind: "named" isn't accepted\. Use one of attack, damage, save, heal, auto\.$/],
    [file, { edition: "2014" }, /^edition: this is a 2014 card, but the deck is 2024\. Use one edition\.$/],
    [file, { summary: "Move \u{1F3C3} fast." }, /\u{1F3C3}/u],
  ] as const) {
    for (const [original, data] of originals) await write(original, data);
    await change(path, changes);
    const bad = await runIn(folder, ["--deck", "mine.json"]);
    assert.equal(bad.code, 1);
    const errors = bad.stderr.split("\n").filter((line) => line.startsWith("Error"));
    assert.equal(errors.length, 1, bad.stderr);
    assert.ok(errors[0].startsWith(`Error: ${path}: `), errors[0]);
    assert.match(errors[0].slice(`Error: ${path}: `.length), message);
    await assert.rejects(readdir(join(folder, "out")));
  }
});

test("--deck prints a new class feature from its file alone, and explains mistakes in it", async (t) => {
  const { folder, read, write, change } = await makeProject(t);
  const file = "cards/class-features/action-surge.json";
  const sword = "cards/weapons/longsword.json";
  const surge = { ...(await read("cards/class-features/uncanny-dodge.json")), id: "action-surge", name: "Action Surge", class: "fighter", level: 2, actionType: null, abilityKind: "triggered", condition: "when you take an action" };
  const originals = [[file, surge], [sword, await read(sword)]] as const;
  for (const [path, data] of originals) await write(path, data);
  await write("mine.json", { name: "Mine", edition: "2024", cards: [{ id: "action-surge" }, { id: "longsword" }] });
  const good = await runIn(folder, ["--deck", "mine.json"]);
  assert.equal(good.code, 0, good.stderr);
  const [front] = await readPdf(await readFile(join(folder, "out/mine-fronts.pdf")));
  for (const words of ["Action Surge", "Trigger", "when you take an action"]) assert.ok(front.texts.some(({ text }) => text === words), words);
  await rm(join(folder, "out"), { recursive: true });

  const classes = "barbarian, bard, cleric, druid, fighter, monk, paladin, ranger, rogue, sorcerer, warlock, wizard";
  for (const [path, changes, message] of [
    [file, { class: "artificer" }, new RegExp(`^class: "artificer" isn't accepted\\. Use one of ${classes}\\.$`)],
    [file, { subclass: undefined }, /^subclass: missing\. Use text that isn't blank, or null if it belongs to the class itself\.$/],
    [file, { level: 21 }, /^level: 21 isn't accepted\. Use a whole number from 1 to 20\.$/],
    [sword, { rolls: [{ kind: "attack", formula: ["STR", "PROF", "LEVEL"] }] }, /^rolls\[0\]\.formula\[2\]: "LEVEL" can only be used on a class feature\.$/],
    [file, { edition: "2014" }, /^edition: this is a 2014 card, but the deck is 2024\. Use one edition\.$/],
    [file, { summary: "Act \u{1F3C3} again." }, /\u{1F3C3}/u],
    [file, { actionType: "reaction", abilityKind: undefined, condition: undefined }, /^condition: missing\. Say when the reaction can be used, such as "when an attack hits you"\.$/],
    [file, { abilityKind: undefined }, /^abilityKind: missing\. Use triggered or passive, because this card takes no action\.$/],
    [file, { actionType: "bonus" }, /^abilityKind: can only be used when actionType is null\.$/],
    [file, { abilityKind: "passive", condition: "if you wear no armor" },
      /^condition: must start with "while" on a passive card, or be left out if it is always on\.$/],
  ] as const) {
    for (const [original, data] of originals) await write(original, data);
    await change(path, changes);
    const bad = await runIn(folder, ["--deck", "mine.json"]);
    assert.equal(bad.code, 1);
    const errors = bad.stderr.split("\n").filter((line) => line.startsWith("Error"));
    assert.equal(errors.length, 1, bad.stderr);
    assert.ok(errors[0].startsWith(`Error: ${path}: `), errors[0]);
    assert.match(errors[0].slice(`Error: ${path}: `.length), message);
    await assert.rejects(readdir(join(folder, "out")));
  }

  for (const [original, data] of originals) await write(original, data);
  await change("mine.json", { character: { classLevels: { fighter: 15, rogue: 8 } } });
  const levels = await runIn(folder, ["--deck", "mine.json"]);
  assert.equal(levels.code, 1);
  assert.match(levels.stderr, /^Error: mine\.json: character\.classLevels: adds up to 23, but a character has at most 20 levels\.$/m);
  await assert.rejects(readdir(join(folder, "out")));
});
