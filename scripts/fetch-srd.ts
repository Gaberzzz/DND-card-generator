// Fetches the 2024 SRD weapons and the spells of levels 0 to 5, and renders card art for each one, and
// for the other cards in scripts/art-icons.json, from game-icons.net. This needs network access, so it is a one-off tool and never part of a card run.
//
//   node scripts/fetch-srd.ts
//
// Writes data/srd-5.2/weapons.json, data/srd-5.2/spells.json, assets/art/<card folder>/*.png
// and assets/art/CREDITS.md. The icon for each card is chosen in
// scripts/art-icons.json.

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const API = "https://api.open5e.com/v2";
const ICONS_ZIP = "https://game-icons.net/archives/svg/zip/000000/transparent/game-icons.net.svg.zip";
const MAX_LEVEL = 5;
const CARD_FOLDERS = ["weapons", "spells", "magic-items", "feats", "class-features"];

// Larger than the 626 × 319 px that the 53 × 27 mm art zone needs. It is a little wider in shape, so the empty
// sides are cropped.
const ART = { width: 1252, height: 568, ink: "#2B2118" };

// Display names from the archive's license.txt. Zeromancer's icons are CC0, the rest CC BY 3.0.
const AUTHORS: Record<string, string> = {
  lorc: "Lorc", delapouite: "Delapouite", sbed: "Sbed", skoll: "Skoll", "carl-olsen": "Carl Olsen",
  "john-colburn": "John Colburn", zeromancer: "Zeromancer", darkzaitzev: "DarkZaitzev", cathelineau: "Cathelineau",
  zajkonur: "Zajkonur", "caro-asercion": "Caro Asercion",
};

type Json = Record<string, any>;

const idOf = (name: string) => name.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function getAll(resource: string): Promise<Json[]> {
  const response = await fetch(`${API}/${resource}/?document__key=srd-2024&limit=500`);
  if (!response.ok) throw new Error(`${resource}: HTTP ${response.status}`);
  const page = (await response.json()) as { results: Json[]; next: string | null };
  if (page.next) throw new Error(`${resource}: more than one page`);
  return page.results;
}

function weaponRecord(raw: Json) {
  const property = (type: string | null) =>
    raw.properties.filter((p: Json) => p.property.type === type).map((p: Json) => ({
      name: p.property.name as string,
      ...(p.detail ? { detail: p.detail as string } : {}),
    }));
  const properties = property(null);
  const mastery = raw.properties.find((p: Json) => p.property.type === "Mastery")?.property;
  const ranged = properties.some((p: Json) => p.name === "Ammunition");
  return {
    id: idOf(raw.name),
    name: raw.name,
    category: `${raw.is_simple ? "Simple" : "Martial"} ${ranged ? "ranged" : "melee"} weapon`,
    damage: { dice: raw.damage_dice, type: raw.damage_type.key },
    range: raw.range ? { normal: raw.range, long: raw.long_range || null } : null,
    properties,
    mastery: mastery ? { name: mastery.name, text: mastery.desc } : null,
    source: `${API}/weapons/${raw.key}/`,
  };
}

function propertyGlossary(weapons: Json[]) {
  const glossary: Record<string, string> = {};
  for (const weapon of weapons) {
    for (const { property } of weapon.properties) glossary[property.name] = property.desc;
  }
  return Object.fromEntries(Object.entries(glossary).sort(([a], [b]) => a.localeCompare(b)));
}

function spellRecord(raw: Json) {
  const upcast = raw.casting_options
    .filter((o: Json) => o.type !== "default" && Object.entries(o).some(([key, value]) => key !== "type" && value !== null))
    .map((o: Json) => Object.fromEntries(Object.entries(o).filter(([, value]) => value !== null)));
  return {
    id: idOf(raw.name),
    name: raw.name,
    level: raw.level,
    school: raw.school.key,
    classes: raw.classes.map((c: Json) => c.name),
    castingTime: raw.casting_time,
    ...(raw.reaction_condition ? { reactionCondition: raw.reaction_condition } : {}),
    range: raw.range_text,
    ...(raw.shape_type ? { area: { shape: raw.shape_type, size: raw.shape_size, unit: raw.shape_size_unit } } : {}),
    duration: raw.duration,
    concentration: raw.concentration,
    ritual: raw.ritual,
    components: {
      v: raw.verbal,
      s: raw.somatic,
      m: raw.material
        ? { text: raw.material_specified, cost: raw.material_cost, consumed: raw.material_consumed }
        : null,
    },
    attackRoll: raw.attack_roll,
    save: raw.saving_throw_ability || null,
    damage: raw.damage_roll ? { dice: raw.damage_roll, types: raw.damage_types } : null,
    description: raw.desc,
    higherLevels: raw.higher_level || null,
    upcast,
    source: `${API}/spells/${raw.key}/`,
  };
}

function writeJson(path: string, value: unknown) {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

const rawWeapons = await getAll("weapons");
const rawSpells = (await getAll("spells")).filter((spell) => spell.level <= MAX_LEVEL);
const byName = (a: Json, b: Json) => a.name.localeCompare(b.name);
const weapons = rawWeapons.map(weaponRecord).sort(byName);
const spells = rawSpells.map(spellRecord).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));

const about = {
  source: "System Reference Document 5.2 (2024 rules), as served by the Open5e API (document srd-2024)",
  api: API,
  fetched: new Date().toISOString().slice(0, 10),
  license: "CC-BY-4.0. Includes material from the SRD by Wizards of the Coast LLC; see the README.",
};
writeJson(join(ROOT, "data/srd-5.2/weapons.json"), { ...about, properties: propertyGlossary(rawWeapons), weapons });
writeJson(join(ROOT, "data/srd-5.2/spells.json"), { ...about, maxLevel: MAX_LEVEL, spells });
console.log(`${weapons.length} weapons, ${spells.length} spells of levels 0 to ${MAX_LEVEL}`);

// Art

const choices = JSON.parse(readFileSync(join(ROOT, "scripts/art-icons.json"), "utf8")) as Record<string, string>;
const fromSrd = [
  ...weapons.map((w) => ({ id: w.id, name: w.name, folder: "weapons" })),
  ...spells.map((s) => ({ id: s.id, name: s.name, folder: "spells" })),
];
/** The other choices are for cards that aren't in the fetched data, so their names come from the card files. */
const fromCards = Object.keys(choices).filter((id) => !fromSrd.some((item) => item.id === id)).map((id) => {
  const folder = CARD_FOLDERS.find((name) => existsSync(join(ROOT, "cards", name, `${id}.json`)));
  if (!folder) throw new Error(`scripts/art-icons.json has "${id}", but no card has that ID.`);
  return { id, name: JSON.parse(readFileSync(join(ROOT, "cards", folder, `${id}.json`), "utf8")).name as string, folder };
});
const wanted = [...fromSrd, ...fromCards];
const unchosen = wanted.filter((item) => !choices[item.id]).map((item) => item.id);
if (unchosen.length) throw new Error(`No icon chosen in scripts/art-icons.json for: ${unchosen.join(", ")}`);

const work = mkdtempSync(join(tmpdir(), "game-icons-"));
try {
  const zip = await fetch(ICONS_ZIP);
  if (!zip.ok) throw new Error(`game-icons archive: HTTP ${zip.status}`);
  writeFileSync(join(work, "icons.zip"), Buffer.from(await zip.arrayBuffer()));
  execFileSync("unzip", ["-q", join(work, "icons.zip"), "-d", join(work, "icons")]);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: ART.width, height: ART.height } });
  const credits: string[] = [];
  for (const item of wanted) {
    const icon = choices[item.id];
    const [author, name] = icon.split("/");
    const svg = readFileSync(join(work, "icons/icons/000000/transparent/1x1", author, `${name}.svg`), "utf8");
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}div{width:${ART.width}px;height:${ART.height}px;` +
        `display:flex;align-items:center;justify-content:center}svg{height:90%;width:auto}` +
        `svg path{fill:${ART.ink}!important}svg path[fill="none"],svg path[d^="M0 0h512v512H0z"]{display:none}</style>` +
        `<div>${svg}</div>`,
    );
    const file = `assets/art/${item.folder}/${item.id}.png`;
    mkdirSync(join(ROOT, "assets/art", item.folder), { recursive: true });
    await page.screenshot({ path: join(ROOT, file), omitBackground: true });
    const license = author === "zeromancer" ? "CC0" : "CC BY 3.0";
    credits.push(
      `| \`${file}\` | ${item.name} | [${name}](https://game-icons.net/1x1/${author}/${name}.html) | ${AUTHORS[author] ?? author} | ${license} |`,
    );
  }
  await browser.close();

  writeFileSync(
    join(ROOT, "assets/art/CREDITS.md"),
    [
      "# Card art credits",
      "",
      "Each picture is an icon from [game-icons.net](https://game-icons.net), recoloured and centred on a",
      "transparent 1252 × 568 px canvas by `scripts/fetch-srd.ts`. Icons made by the authors below, under",
      "[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) unless marked CC0.",
      "",
      "| File | Card | Icon | Author | License |",
      "| --- | --- | --- | --- | --- |",
      ...credits,
      "",
    ].join("\n"),
  );
  console.log(`${credits.length} pictures in assets/art/`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
