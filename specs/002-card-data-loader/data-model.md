# Data Model: Card Data, Loader and Test Cards

**Date**: 2026-12-25 | **Plan**: [plan.md](./plan.md)

[contracts/files.md](./contracts/files.md) lists every field and what it accepts. This document covers
how the parts relate, the checks across files, and the test card data.

## Relationships

```text
Deck ── has 1 or more ── Entry ── names by ID ── Card ── has 0 to 2 ── Roll
  └── may have one ── Character ── lists by ID ── Weapon cards
```

- A **card** is a weapon or a spell, chosen by `type`.
- A **roll** is one of five kinds, chosen by `kind`.
- Nothing is stored between runs, and no file is changed.

## General rules

| Rule | Detail |
| --- | --- |
| Text | At least one character that isn't a space. A blank `art` counts as no art. |
| Unknown fields | Error at every level, including inside rolls and `character` |
| Optional fields | Left out, not `null`. Only `range.long` and `components.m` accept `null`. |
| Numbers | Whole numbers only, never text such as `"3"` |
| Dice | Count of 1 or more, `d`, then 4, 6, 8, 10, 12 or 20, then optionally `+` and a whole number above 0. Spaces around `+` are allowed. |

## Checks across files

| Check | Reported against | Runs when |
| --- | --- | --- |
| Each entry's ID has exactly one file | Deck, `cards[n].id` | the ID is well formed |
| No ID is listed twice | Deck, `cards[n].id` of the later entry | the ID is well formed |
| `id` matches the file name | Card, `id` | `id` is well formed |
| `type` matches the folder | Card, `type` | `type` is valid |
| Card and deck editions match | Card, `edition` | both editions are valid |
| Proficient weapons exist | Deck, `character.proficientWeapons[n]` | the ID is well formed |
| A filled deck has the values it needs | Deck, `character.<field>` | `fill` is `true`; uses each card with no errors of its own |
| Art file exists | Card, `art` (warning) | `art` is text |

A missing character value is reported once, naming every card that needs it. If `spellAbility` is
missing, no modifier is reported for `SPELL`, because the one it needs isn't known yet.

## Load result

| Field | Contents |
| --- | --- |
| `errors` | Problems that stop the run, in message order |
| `warnings` | Problems that don't, in message order |
| `deck` | The checked deck with defaults filled in, only if there are no errors |
| `cards` | Checked cards with quantities, in deck order, only if there are no errors |

A **problem** has a file path as shown to the user, an optional field path and a message.

The total is the sum of the quantities. The number of sheets comes from a
new `sheetCount` in `src/impose.ts`, which `splitSheets` also uses. Calling `splitSheets` itself would
build a list of every card, so a mistyped quantity such as 1000000000 could exhaust memory.

## Test cards

All use edition `2024` and `actionType` `action`, and none has art. The weapon and spell examples in
the product spec are the starting point for Longsword and Burning Hands.

| Card | Rolls | Other values |
| --- | --- | --- |
| Longsword | `attack` STR + PROF; `damage` 1d8 slashing + STR | Martial melee weapon; range 5; `versatile`; two hands 1d10; Sap |
| Shortbow | `attack` DEX + PROF; `damage` 1d6 piercing + DEX | Simple ranged weapon; range 80/320; `ammunition`, `two-handed`; Vex; rules text says it needs arrows |
| Fire Bolt | `attack` SPELL + PROF; `damage` 1d10 fire, no formula | Evocation cantrip, level 0; 120 ft; scaling 2d10 at level 5, 3d10 at 11, 4d10 at 17 |
| Burning Hands | `save` DEX, half, 8 + PROF + SPELL; `damage` 3d6 fire, no formula | Level 1 evocation; Self; 15 ft cone; +1d6 per slot level above 1 |
| Cure Wounds | `heal` 2d8 + SPELL | Level 1 abjuration; Touch; +2d8 per slot level above 1 |
| Magic Missile | `auto` 1d4 + 1 force, `count` 3, `countLabel` `darts` | Level 1 evocation; 120 ft; +1 dart per slot level above 1 |

All four spells have casting time "Action", duration "Instant", verbal and somatic components, no
material, no concentration and no ritual.
