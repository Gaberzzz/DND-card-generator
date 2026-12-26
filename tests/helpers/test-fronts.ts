import type { ExpectedFront } from "./check-card.ts";

const front = (name: string, action: string, typeLine: string, rolls: string, circles: number, text: string, footer: string): ExpectedFront =>
  ({ name, action, art: action === "Action" ? "Weapon" : "Spell", typeLine, rolls, circles, text, footer });
/** The six test cards' fronts in a blank deck, in deck order. */
export const EXPECTED = [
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
