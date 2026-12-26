# Research: Filled Decks from Character Stats

**Date**: 2026-12-26 | **Plan**: [plan.md](./plan.md)

Widths come from a throwaway prototype that drew text in this project's bundled Alegreya Sans at the card's
sizes. It ran in the cloud container, whose Chromium isn't the locked version, so sizes are approximate to
about 0.1 mm.

## 1. Where totals are worked out

- **Decision**: a new pure module, `src/resolve.ts`, called by `describeFront` when a deck is filled.
- **Rationale**: the arithmetic is the part most worth testing, and it needs no browser. Keeping it out of
  the template means the fit and character checks see the same numbers as the page.
- **Alternatives considered**: working out totals in the loader and storing them on each card, which would
  mix character values into card data and break "cards hold rules" in memory. Working them out in the
  template, which can only be tested through a browser.

## 2. Proficiency with weapons

- **Decision**: `PROF` counts on every spell, and on a weapon only if the weapon's ID is in
  `proficientWeapons`. When it doesn't count, it adds 0 and is left out of the label, which ends with
  ", not proficient".
- **Rationale**: in the 2024 rules a character adds proficiency to their own spell attacks and save DCs,
  and to weapon attacks only with weapons they are proficient with. A list of IDs is the field step 2
  already added and checks.
- **Alternatives considered**: weapon categories such as "simple weapons", which needs new fields and a
  category on every weapon card. Silently leaving `PROF` out, which makes a lower number look like a mistake.

## 3. Space for labels

- **Decision**: the label stays on one 6 pt line. No change to the rolls zone.
- **Rationale**: the prototype measured the generated labels against the narrower first roll, which is
  25.5 mm wide:

  | Label | Width |
  | --- | --- |
  | STR, not proficient | 15.1 mm |
  | higher STR/DEX + PROF | 19.4 mm |
  | higher STR/DEX, not proficient | 25.1 mm, the longest label a single ability can make |

  Every label from one ability and `PROF` fits. A label with an extra whole number, such as
  "higher STR/DEX + 1, not proficient", doesn't fit, and is reported by the existing zone check with the
  `formula` field to shorten.
- **Alternatives considered**: a second label line, which needs 2.6 mm the rolls zone doesn't have. "no
  PROF", which is shorter but means nothing to a new player.

## 4. Size of numbers

- **Decision**: 11 pt bold, the same as the dice, centred in the 9 mm circle.
- **Rationale**: the circle has 8.4 mm inside its outline. Measured widths:

  | Number | Width |
  | --- | --- |
  | `−5` | 3.5 mm |
  | `24`, the largest possible save DC from stats alone | 3.8 mm |
  | `−10`, `100` | 5.3 mm, 5.4 mm |
  | `−100` | 7.3 mm |

  Any total from −100 to 999 fits, which covers SC-006 with a wide margin. Wider numbers can only come
  from large whole numbers in a formula, and are reported by the new circle check.
- **Alternatives considered**: smaller numbers so a 4-digit total fits, which no real card needs and which
  would make numbers harder to read than the dice beside them.

## 5. Negative totals and the `+`

- **Decision**: the minus sign is U+2212 inside the circle, and the `+` before the circle stays, so
  Longsword prints `d20 +` and a circle holding `−1`. After `DC`, nothing changes.
- **Rationale**: constitution principle III says every circle MUST follow a printed `+` or `DC`. The
  project owner chose this over amending the constitution, after `/speckit-analyze` found that leaving out
  the `+`, as the product spec first said, broke that rule. The circle also stays in exactly the same place
  as in a blank deck. U+2212 is in the bundled font, and the same sign is already used in labels.
- **Alternatives considered**: leaving out the `+`, which breaks principle III and moves the circle.
  Printing `d20 −` and a circle holding `1`, which breaks it too, because `−` is neither `+` nor `DC`.
  Amending the constitution, which the project owner turned down.

## 6. Checking numbers fit

- **Decision**: a second measurement in the existing fit check, run on every circle that holds text,
  comparing the text's width with the circle's inner width.
- **Rationale**: the zone check compares cells with their zone, and a circle can't grow. The new check runs
  in the same page and the same pass, so it costs almost nothing.
- **Alternatives considered**: a fixed limit on digits, which would duplicate font widths in code and could
  drift from what is drawn.

## 7. The example deck

- **Decision**: `decks/starter-wizard.json`, with the product spec's wizard and all six test cards, and
  Shortbow as its one proficient weapon.
- **Rationale**: the product spec's command example already names this file. The wizard's STR −1 and
  Longsword, a martial weapon, give a negative and a non-proficient total. Shortbow is a simple weapon,
  which a 2024 wizard is proficient with.

  | Card | Printed |
  | --- | --- |
  | Longsword | `d20 + (−1)` "STR, not proficient", `1d8 + (−1)` "STR" |
  | Shortbow | `d20 + 4` "DEX + PROF", `1d6 + 2` "DEX" |
  | Fire Bolt | `d20 + 5` "SPELL + PROF", `1d10` no circle |
  | Burning Hands | `DC 13` "8 + PROF + SPELL", `3d6` no circle |
  | Cure Wounds | `2d8 + 3` "SPELL" |
  | Magic Missile | `3 darts, 1d4 + 1 each`, no circle |

- **Alternatives considered**: a second test deck beside `test-cards.json` with an invented character,
  which would leave the product spec's example pointing at a file that doesn't exist.
