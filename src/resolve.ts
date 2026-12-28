// Works out what a formula adds up to for one character. The loader has already checked that the
// character has every value a filled deck's formulas use, so a missing one here is a bug.

import type { Ability, Card, Character, Term, Weapon } from "./schema.ts";

export type Total = {
  value: number;
  /** False only for a weapon, magic or not, that the character isn't proficient with, whose formula has PROF. */
  proficient: boolean;
};

function need<T>(value: T | undefined, field: string): T {
  if (value === undefined) throw new Error(`the character has no ${field}, which the loader should have caught`);
  return value;
}

/** The ID to look for in `proficientWeapons`, or nothing if PROF always counts. */
export const proficiencyId = (card: Card): string | undefined =>
  card.type === "weapon" ? card.id : card.type === "magic-item" ? card.baseWeapon : undefined;

/** The weapon whose range, properties, two-handed damage and mastery the card prints: itself or its base weapon. */
export function weaponOf(card: Card): Weapon | undefined {
  if (card.type === "weapon") return card;
  if (card.type !== "magic-item" || card.baseWeapon === undefined) return undefined;
  if (!card.base) throw new Error(`${card.id} has no card for ${card.baseWeapon}, which the loader should have added`);
  return card.base;
}

export function resolveFormula(card: Card, formula: Term[], character: Character): Total {
  const modifier = (ability: Ability) => need(character.modifiers?.[ability], `modifiers.${ability}`);
  const weaponId = proficiencyId(card);
  let proficient = true;
  let value = 0;
  for (const term of formula) {
    if (typeof term === "number") value += term;
    else if (term === "FINESSE") value += Math.max(modifier("STR"), modifier("DEX"));
    else if (term === "SPELL") value += modifier(need(character.spellAbility, "spellAbility"));
    else if (term === "LEVEL") {
      if (card.type !== "class-feature") throw new Error(`${card.id} uses LEVEL, which only class features can`);
      value += need(character.classLevels?.[card.class], `classLevels.${card.class}`);
    }
    else if (term === "PROF") {
      if (weaponId !== undefined && !need(character.proficientWeapons, "proficientWeapons").includes(weaponId)) {
        proficient = false;
      } else {
        value += need(character.proficiency, "proficiency");
      }
    } else value += modifier(term);
  }
  return { value, proficient };
}
