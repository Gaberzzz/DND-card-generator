// Works out what a formula adds up to for one character. The loader has already checked that the
// character has every value a filled deck's formulas use, so a missing one here is a bug.

import type { Ability, Card, Character, Term } from "./schema.ts";

export type Total = {
  value: number;
  /** False only for a weapon the character isn't proficient with, whose formula has PROF. */
  proficient: boolean;
};

function need<T>(value: T | undefined, field: string): T {
  if (value === undefined) throw new Error(`the character has no ${field}, which the loader should have caught`);
  return value;
}

export function resolveFormula(card: Card, formula: Term[], character: Character): Total {
  const modifier = (ability: Ability) => need(character.modifiers?.[ability], `modifiers.${ability}`);
  let proficient = true;
  let value = 0;
  for (const term of formula) {
    if (typeof term === "number") value += term;
    else if (term === "FINESSE") value += Math.max(modifier("STR"), modifier("DEX"));
    else if (term === "SPELL") value += modifier(need(character.spellAbility, "spellAbility"));
    else if (term === "PROF") {
      if (card.type === "weapon" && !need(character.proficientWeapons, "proficientWeapons").includes(card.id)) {
        proficient = false;
      } else {
        value += need(character.proficiency, "proficiency");
      }
    } else value += modifier(term);
  }
  return { value, proficient };
}
