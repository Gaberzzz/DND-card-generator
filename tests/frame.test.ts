import assert from "node:assert/strict";
import { test } from "node:test";
import { BAR_COLOURS, GOLD, INK, LEAF, PARCHMENT, WHITE, barKey, drawFrame } from "../src/templates/frame.ts";
import { TEST_CARDS } from "./helpers/print-cards.ts";

/** WCAG 2 contrast ratio between two #RRGGBB colours. */
function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test("title bar colours: steel for weapons, midnight blue for magic items, dark wine for feats, deep indigo for class features and one for each school", () => {
  assert.deepEqual(BAR_COLOURS, {
    weapon: "#4F5B66",
    "magic-item": "#1F2A44",
    feat: "#4A0F2A",
    "class-feature": "#28104A",
    abjuration: "#2F5D8A",
    conjuration: "#7A5C14",
    divination: "#3F6672",
    enchantment: "#9A3F6B",
    evocation: "#A3341F",
    illusion: "#6A4A94",
    necromancy: "#3F5B3A",
    transmutation: "#7A4A22",
  });
  assert.deepEqual(TEST_CARDS.map(({ card }) => barKey(card)),
    ["weapon", "weapon", "evocation", "evocation", "abjuration", "evocation"]);
});

test("white title text and body text are easy to read", () => {
  for (const [key, colour] of Object.entries(BAR_COLOURS)) {
    assert.ok(contrast(WHITE, colour) >= 4.5, `white on ${key} is ${contrast(WHITE, colour).toFixed(2)}:1`);
  }
  assert.ok(contrast(INK, PARCHMENT) >= 7);
});

/** Every number pair in a path, as points. */
const pointsOf = (d: string) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);

test("the frame: parchment, title bar, gold rule, leaves, separators and outline", () => {
  const front = drawFrame("front", "weapon");
  assert.match(front.under, /<rect x="3" y="3" width="57" height="82" fill="#F6ECD4"\/>/);
  assert.match(front.under, /<rect x="4" y="4" width="55" height="6" fill="#4F5B66"\/>/);
  assert.match(front.under, new RegExp(`<rect x="4" y="4" width="55" height="80" fill="none" stroke="${GOLD}" stroke-width="0.3"/>`));
  assert.deepEqual([...front.under.matchAll(/M4 ([\d.]+)H59/g)].map(([, y]) => Number(y)), [44.5, 61.5, 78.5]);
  assert.match(front.over, /<rect x="5" y="11" width="53" height="27" fill="none" stroke="#B08D3C" stroke-width="0.2"\/>/);

  const leaves = [...front.under.matchAll(/<path d="([^"]+)" fill="#B08D3C" stroke="none"/g)];
  assert.equal(leaves.length, 4);
  // The drawing is mirrored into the corners, so one leaf in its square proves all four.
  for (const [x, y] of pointsOf(leaves[0][1])) {
    assert.ok(x >= 3.3 && x <= 4.5 && y >= 3.3 && y <= 4.5, `${x} ${y} is inside the corner square`);
  }
  assert.ok(LEAF.from >= 3.3 && LEAF.to <= 4.5);

  const back = drawFrame("back", "evocation");
  assert.match(back.under, /fill="#A3341F"/);
  assert.deepEqual([...back.under.matchAll(/M4 ([\d.]+)H59/g)].map(([, y]) => Number(y)), [78.5]);
  assert.equal(back.over, "");
});
