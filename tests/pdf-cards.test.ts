import assert from "node:assert/strict";
import { test } from "node:test";
import { checkBorder, checkFront, corner, textsIn } from "./helpers/check-card.ts";
import type { ExpectedFront } from "./helpers/check-card.ts";
import { checkMargins, checkSamePage, label, near } from "./helpers/check-page.ts";
import { TEST_CARDS, entries, printCards, spell, weapon } from "./helpers/print-cards.ts";

const front = (name: string, action: string, typeLine: string, rolls: string, circles: number, text: string, footer: string): ExpectedFront =>
  ({ name, action, art: action === "Action" ? "Weapon" : "Spell", typeLine, rolls, circles, text, footer });
const EXPECTED = [
  front("Longsword", "Action", "Martial melee weapon", "To hit Slashing damage d20 + 1d8 + STR + PROF STR", 2,
    "A reliable blade for one or two hands. Versatile. Two hands: roll 1d10 instead.", "Melee, 5 ft"),
  front("Shortbow", "Action", "Simple ranged weapon", "To hit Piercing damage d20 + 1d6 + DEX + PROF DEX", 2,
    "A light bow for hitting targets from a distance. Ammunition, two-handed. Tip: Each attack uses one arrow.", "Ranged, 80/320 ft"),
  front("Fire Bolt", "Cantrip, action", "Evocation cantrip", "To hit Fire damage d20 + 1d10 SPELL + PROF no bonus", 1,
    "Fire damage to one target. Tip: Costs no spell slot.", "120 ft, instant"),
  front("Burning Hands", "Level 1, action", "Level 1 evocation", "DEX save Fire damage DC 3d6 8 + PROF + SPELL no bonus", 1,
    "Everyone in the cone saves. On a success: half damage. Tip: The cone hits friends too.", "Self, 15 ft cone, instant"),
  front("Cure Wounds", "Level 1, action", "Level 1 abjuration", "Healing 2d8 + SPELL", 1,
    "Heal one creature you touch. Tip: You can heal yourself.", "Touch, instant"),
  front("Magic Missile", "Level 1, action", "Level 1 evocation", "Force damage 3 darts, 1d4 + 1 each always hits", 0,
    "Three darts that always hit. Tip: Split the darts, or aim them all at one target.", "120 ft, instant"),
];

test("the six test cards print in order, with every word and circle in its zone", async () => {
  const { fronts, backs, combined } = await printCards(TEST_CARDS);
  EXPECTED.forEach((expected, slot) => checkFront(fronts[0], corner(slot), expected));
  assert.equal(fronts[0].texts.length, textsOnCards(fronts[0], 6) + 1, "nothing but the sheet label is outside the cards");
  assert.deepEqual([fronts.length, backs.length, combined.length], [1, 1, 2]);
  checkMargins(fronts[0], "a4", "front");
  checkMargins(backs[0], "a4", "back");
  assert.equal(label(fronts[0]).text, "Sheet 1 front");
});

const textsOnCards = (page: Parameters<typeof textsIn>[0], count: number) =>
  Array.from({ length: count }, (_, slot) => textsIn(page, corner(slot)).length).reduce((a, b) => a + b);

test("weapons and spells keep everything in the same place", async () => {
  const { fronts: [page] } = await printCards(TEST_CARDS);
  const find = (slot: number, text: string) => {
    const found = textsIn(page, corner(slot)).find((item) => item.text.trim() === text);
    assert.ok(found, `${text} on card ${slot + 1}`);
    return { left: found.x - found.width / 2, y: found.y };
  };
  const pairs = [["Longsword", "Fire Bolt"], ["Martial melee weapon", "Evocation cantrip"], ["To hit", "To hit"],
    ["Slashing damage", "Fire damage"], ["STR", "no bonus"], ["Melee, 5 ft", "120 ft, instant"]];
  for (const [weaponText, spellText] of pairs) {
    const [a, b] = [find(0, weaponText), find(2, spellText)];
    near(a.left, b.left, 0.05, `${weaponText} and ${spellText}, across`);
    near(a.y, b.y, 0.05, `${weaponText} and ${spellText}, down`);
  }
  near(find(0, "To hit").left, 5, 0.1, "first roll");
  near(find(0, "Slashing damage").left, 31.5, 0.1, "second roll");
  near(find(4, "Healing").left, 5, 0.1, "only roll");
});

test("harder cards fit", async () => {
  const rays = spell({
    name: "Scorching Ray", level: 2,
    rolls: [{ kind: "attack", formula: ["SPELL", "PROF"] }, { kind: "damage", dice: "2d6", damageType: "fire", count: 3, countLabel: "rays" }],
  });
  const long = spell({ name: "Protection from Evil and Good", level: 1, actionType: "bonus", rolls: [], concentration: true, ritual: true });
  const finesse = weapon({
    name: "Club",
    rolls: [{ kind: "attack", formula: ["FINESSE", "PROF"] }, { kind: "damage", dice: "10d10", damageType: "bludgeoning", formula: ["FINESSE"] }],
  });
  const symbols = spell({ name: "Q&A", summary: "<b>One</b> & two.\nThree.", tip: undefined });
  const { fronts: [page] } = await printCards(entries(rays, long, finesse, symbols));
  const [, , fireBolt] = EXPECTED;
  checkFront(page, corner(0), { ...fireBolt, name: "Scorching Ray", action: "Level 2, action", rolls: "To hit Fire damage d20 + 3 rays, 2d6 each SPELL + PROF no bonus" });
  checkFront(page, corner(1), { ...fireBolt, name: "Protection from Evil and Good", action: "Level 1, bonus action", art: "Concentration Ritual Spell", rolls: "No roll needed", circles: 0 });
  checkFront(page, corner(2), { ...EXPECTED[0], name: "Club", rolls: "To hit Bludgeoning damage d20 + 10d10 + higher STR/DEX + PROF higher STR/DEX" });
  checkFront(page, corner(3), { ...fireBolt, name: "Q&A", text: "<b>One</b> & two. Three." });
  const lines = textsIn(page, corner(3)).filter((text) => text.y > 62 && text.y < 78);
  assert.equal(new Set(lines.map((text) => text.y.toFixed(1))).size, 2, "the line break is kept");
});

for (const count of [1, 9, 10, 18]) {
  test(`${count} cards: page counts, and every back behind its front`, async () => {
    // Names are letters, because the page has other numbers on it.
    const cards = entries(...Array.from({ length: count }, (_, i) => weapon({ name: `Card ${String.fromCharCode(65 + i)}` })));
    for (const paper of ["a4", "letter"] as const) {
      for (const flip of ["long", "short"] as const) {
        const { fronts, backs, combined } = await printCards(cards, { paper, flip });
        const sheets = Math.ceil(count / 9);
        assert.deepEqual([fronts.length, backs.length, combined.length], [sheets, sheets, sheets * 2]);
        const [side, top] = paper === "a4" ? [10.5, 16.5] : [13.45, 7.7];
        for (let sheet = 0; sheet < sheets; sheet++) {
          checkSamePage(combined[sheet * 2], fronts[sheet]);
          checkSamePage(combined[sheet * 2 + 1], backs[sheet]);
          const here = cards.slice(sheet * 9, sheet * 9 + 9);
          assert.equal(backs[sheet].texts.filter((text) => text.text === "Back not ready yet").length, here.length);
          here.forEach(({ card }, slot) => {
            const [row, col] = [Math.floor(slot / 3), slot % 3];
            const [backRow, backCol] = flip === "long" ? [row, 2 - col] : [2 - row, col];
            const at = { x: side + 63 * backCol, y: top + 88 * backRow };
            const texts = textsIn(backs[sheet], at);
            assert.equal(texts.length, 2);
            const name = texts.find((text) => text.text === card.name);
            assert.ok(name, `${card.name} back`);
            assert.equal(name.angle, flip === "long" ? 0 : 180);
            near(name.x, 31.5, 0.2, "name is centred");
            checkBorder(backs[sheet], at);
            assert.ok(textsIn(fronts[sheet], { x: side + 63 * col, y: top + 88 * row }).some((text) => text.text === card.name));
          });
        }
      }
    }
  });
}

test("90 cards take under 30 seconds, and a second run gives the same pages", async () => {
  const cards = entries(...Array.from({ length: 90 }, (_, i) => TEST_CARDS[i % 6].card));
  const start = performance.now();
  const first = await printCards(cards);
  const time = performance.now() - start;
  assert.ok(time < 30_000, `${time} ms`);
  assert.equal(first.combined.length, 20);
  const second = await printCards(cards);
  first.combined.forEach((page, i) => checkSamePage(page, second.combined[i]));
});
