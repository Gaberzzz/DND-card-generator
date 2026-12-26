import assert from "node:assert/strict";
import { test } from "node:test";
import { backCorner, checkBack, checkFront, corner, textsIn } from "./helpers/check-card.ts";
import { EXPECTED } from "./helpers/test-fronts.ts";
import { checkMargins, checkSamePage, label, near } from "./helpers/check-page.ts";
import { TEST_CARDS, entries, printCards, spell, weapon } from "./helpers/print-cards.ts";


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

const LONGSWORD_RULES = "Versatile: use both hands to roll the larger damage die. Only if you have Weapon Mastery " +
  "Sap: On a hit, the target has Disadvantage on its next attack roll before your next turn starts.";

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
          assert.equal(backs[sheet].texts.filter((text) => text.text === "longsword").length, here.length);
          here.forEach(({ card }, slot) => {
            const [row, col] = [Math.floor(slot / 3), slot % 3];
            const back = { name: card.name, id: "longsword", rules: LONGSWORD_RULES };
            checkBack(backs[sheet], backCorner(slot, paper, flip), back, flip === "long" ? 0 : 180);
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
