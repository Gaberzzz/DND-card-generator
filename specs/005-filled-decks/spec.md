# Feature Specification: Filled Decks from Character Stats

**Feature Branch**: `claude/quirky-babbage-gwv0zd`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "step 5 of the spec" (step 5 of the build order in docs/product-spec.md:
filled decks from character stats)

Until now every circle prints empty, and a player writes their own numbers in. This feature lets a deck
fill the circles in for one character: the deck's character stats are put into each card's formula, and
the total prints inside the circle. The card files don't change, so the same card still prints blank in
a blank deck.

**In scope**: working out the number for every circle in a deck with `"fill": true`, printing it inside
the circle, the label of a weapon the character isn't proficient with, and a supplied filled example deck.

**Out of scope**: frame art, icons, parchment and title bar colours (step 6). Backs don't change. Blank
decks and the calibration deck don't change.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Print cards with my numbers already in (Priority: P1)

A player writes their character's modifiers and proficiency bonus into a deck and sets `"fill": true`.
Every circle prints the right total, so at the table they only roll the dice and add the printed number.

**Why this priority**: it is the whole point of this step, and the deck format already accepts the
character's stats.

**Independent Test**: run the supplied filled example deck, and compare each circle with a total worked
out by hand from the deck's character.

**Acceptance Scenarios**:

1. **Given** the supplied filled deck, whose character has INT +3 and proficiency +2, **When** it is run,
   **Then** Burning Hands prints `DC 13`, Fire Bolt prints `d20 + 5` and Cure Wounds prints `2d8 + 3`.
2. **Given** the same deck, whose character is proficient with Shortbow and has DEX +2, **When** it is
   run, **Then** Shortbow prints `d20 + 4` and `1d6 + 2`.
3. **Given** a character with STR −1 who isn't proficient with Longsword, **When** the deck is run,
   **Then** Longsword prints `d20 +` and `1d8 +`, each followed by a circle holding `−1`.
4. **Given** Fire Bolt's damage and Magic Missile, **When** they are drawn in a filled deck, **Then**
   they have no circle, the same as in a blank deck.
5. **Given** the same card in a blank deck and in a filled deck, **When** both are run, **Then** the
   blank deck's circle is empty and the filled deck's circle holds the number, with no change to the
   card file.

---

### User Story 2 - Know what a printed number is made of (Priority: P2)

A new player looks at a filled card and wants to know where a number came from, or why a weapon's
attack is lower than they expected.

**Why this priority**: a number with no explanation is hard to check, and a new player may not know
that proficiency only applies to some weapons.

**Independent Test**: run one deck with a proficient and a non-proficient weapon, and read each label.

**Acceptance Scenarios**:

1. **Given** a filled Burning Hands, **When** its front is drawn, **Then** the label under the circle
   still says "8 + PROF + SPELL".
2. **Given** a filled Longsword for a character who isn't proficient with it, **When** its front is
   drawn, **Then** the attack label says "STR, not proficient".
3. **Given** a filled Shortbow for a character who is proficient with it, **When** its front is drawn,
   **Then** the attack label says "DEX + PROF", as in a blank deck.

---

### User Story 3 - Catch a deck that can't be filled in (Priority: P3)

Someone sets `"fill": true` but leaves out a stat that a card needs, or gives a number too big for the
circle. The run stops and says what to fix, so no card prints with a wrong or missing number.

**Why this priority**: the checks for missing stats already exist from step 2. This story keeps them and
adds the one new way a filled card can go wrong.

**Independent Test**: remove one stat at a time from the supplied filled deck, then add a card whose
formula gives a very large total, and check that each run fails and saves nothing.

**Acceptance Scenarios**:

1. **Given** a filled deck with Burning Hands and no `spellAbility`, **When** it is run, **Then** the run
   fails, names the missing field and the card that needs it, and saves no PDF.
2. **Given** a filled deck whose total is too wide for its circle, **When** it is run, **Then** the run
   fails with the card's file, the roll, the number and the overflow in millimetres.
3. **Given** a filled deck that runs without errors, **When** it is run, **Then** no warning says that
   circles can't be filled in.

---

### Edge Cases

- **Total of zero**: prints `+ 0`, so the player can see the circle has been filled in.
- **Negative total**: prints as `−1` inside the circle, and the `+` before it stays, because every circle
  follows a printed `+` or `DC`. `DC` keeps its number as it is.
- **Card with no circles in a filled deck**: prints exactly as in a blank deck.
- **Whole numbers in a formula**, such as `8` in a save DC or `1` for a magic weapon: added to the total.
- **`FINESSE`**: uses the higher of the STR and DEX modifiers. When both are equal, either gives the same
  total.
- **`SPELL`**: uses the modifier of the character's `spellAbility`.
- **`PROF` on a spell**: always added, because a character is proficient with their own spells.
- **`PROF` on a weapon not in `proficientWeapons`**: left out of the total, and the label says why. An
  empty `proficientWeapons` list means no weapon is proficient.
- **Same weapon in two decks**: one deck can be proficient with it and the other not, without changing
  the card file.
- **Several copies of one card**: every copy prints the same number.
- **Blank deck with a character**: circles stay empty, and the character is only checked for wrong
  values, as before.
- **Picture backs, either flip setting, offsets, both paper sizes**: fronts are filled in the same way,
  and backs don't change.

## Requirements *(mandatory)*

### Functional Requirements

**Working out the number**

- **FR-001**: With `"fill": true`, every circle MUST hold the sum of its roll's formula terms, using the
  deck's character:

  | Term | Value |
  | --- | --- |
  | `STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA` | That ability's modifier |
  | `FINESSE` | The higher of the STR and DEX modifiers |
  | `SPELL` | The modifier of the ability named by `spellAbility` |
  | `PROF` on a spell | `proficiency` |
  | `PROF` on a weapon in `proficientWeapons` | `proficiency` |
  | `PROF` on any other weapon | 0, and the term is left out of the label (FR-007) |
  | A whole number | That number |

- **FR-002**: The number MUST depend only on the card file and the deck. The same card in the same deck
  MUST always print the same number, on every copy.
- **FR-003**: Card files MUST NOT need any change to print filled in. A card that prints in a blank deck
  MUST print in a filled deck if the character has the stats its formulas use.

**Printing the number**

- **FR-004**: A filled circle MUST keep the size and colour of an empty circle, and hold its number
  centred in 11 pt `#2B2118` text, the same size and colour as the dice. It MUST stay where the empty
  circle is.
- **FR-005**: The printed `+` or `DC` before a circle MUST stay in a filled deck. A total of zero or more
  MUST print as that number, such as `d20 + 5`. A negative total MUST print with a minus sign inside the
  circle, such as `−1`, so `d20 +` is followed by a circle holding `−1`.
- **FR-006**: A roll with no formula MUST print as in a blank deck, with no circle.

**Labels**

- **FR-007**: The label under a filled circle MUST be the same as in a blank deck, except for a weapon
  the character isn't proficient with. There, every label whose formula has `PROF` MUST leave `PROF` out
  and end with ", not proficient", such as "STR, not proficient". A formula of `PROF` alone MUST print as
  "not proficient".

**Checks**

- **FR-008**: A filled deck MUST still be checked for the stats its cards need, as in
  `specs/002-card-data-loader` FR-015. Any missing stat MUST stop the run before anything is drawn.
- **FR-009**: A number that doesn't fit inside its circle, or a label that doesn't fit its zone, MUST be
  an error naming the card's file, the side, the zone and the overflow in millimetres to one decimal
  place. A circle error MUST also give the number, and a label error the fields to shorten, as for any
  other zone. Each problem MUST be reported once. Nothing MUST be clipped, hidden or shrunk.
- **FR-010**: A filled deck that has the stats it needs MUST NOT give the warning that circles can't be
  filled in yet. That warning MUST no longer exist.

**Deck output**

- **FR-011**: Filled fronts MUST follow every placement, mirroring, output and sheet label rule in
  `specs/001-print-layout-calibration`, and every zone rule in `specs/003-card-front-template`.
- **FR-012**: Backs MUST NOT change with `fill` or `character`, as in `specs/004-card-back-template`
  FR-008.
- **FR-013**: Blank decks and the calibration deck MUST look exactly as before.
- **FR-014**: A run with any error MUST save no PDF, keep earlier files and fail with a non-zero exit
  code. A run with only warnings MUST succeed.
- **FR-015**: The same files and options MUST always give the same visible pages and messages, and a run
  MUST NOT need network access.
- **FR-016**: The project MUST include a filled example deck that names all six test cards, with a
  character whose stats give both a positive and a negative total, and one proficient and one
  non-proficient weapon.
- **FR-017**: The README MUST explain how to fill a deck in, what each character field means, how each
  term is worked out, and what "not proficient" means. It MUST no longer say that circles always print
  empty.

### Key Entities

- **Character**: the stats in a deck: six ability modifiers, a proficiency bonus, a spellcasting ability
  and the weapons the character is proficient with. Its format doesn't change in this step.
- **Filled circle**: a circle holding the total of its roll's formula for the deck's character.
- **Filled deck**: a deck with `"fill": true`, whose fronts show one character's numbers while its card
  files stay blank.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In the supplied filled deck, every circle on every card matches a total worked out by hand
  from the deck's character.
- **SC-002**: The same six card files print with empty circles in the blank test deck and with numbers in
  the filled deck, with no card file changed.
- **SC-003**: Every roll kind with a circle (attack, damage with a formula, save, heal) is covered by at
  least one filled test card, and both a negative and a non-proficient total are covered.
- **SC-004**: Someone new to the game, given a filled card, can say what to add to their roll within 5
  seconds.
- **SC-005**: In the generated files, every filled circle is within 0.1 mm of the position of the empty
  circle it replaces, and blank-deck pages are unchanged.
- **SC-006**: Every total from −5 to 30 fits inside a circle.
- **SC-007**: A filled deck of 90 cards finishes in under 30 seconds on an ordinary laptop.

SC-004 needs a person who is new to the game. Until someone does it, it is reported as not done.

## Assumptions

- **Label for a non-proficient weapon**: the label says "not proficient" instead of silently leaving
  `PROF` out, so a new player can see why the number is lower. Proficient weapons and spells keep the
  label they have in a blank deck, which shows what the number is made of.
- **Zero prints as a number**: an empty circle in a filled deck would look like a mistake.
- **Spells always add proficiency**: in the 2024 rules a character adds their proficiency bonus to
  attack rolls and save DCs of their own spells.
- **Character format**: step 2 already defined and checked it, so this step adds no fields.
- **Biggest totals**: modifiers run from −5 to 10 and proficiency from 2 to 6, so a save DC is at most
  24. Whole numbers in formulas can raise a total further, and a total too wide for its circle is caught
  by FR-009.
- **Example character**: the example deck uses the product spec's starter wizard (STR −1, DEX +2,
  CON +1, INT +3, WIS +1, CHA +0, proficiency +2, INT for spells), proficient with Shortbow only, which is a
  simple weapon. Longsword is martial, so it shows the non-proficient label.
- **Physical print test**: the test from step 1 is still not done. This step changes what is printed in
  the circles but not page geometry, so it can go ahead, but no real cards are printed for use until that
  test passes.
- **Dependencies**: the project constitution v1.1.0, `docs/product-spec.md` and the specs for steps 1 to 4.
  This spec replaces `specs/003-card-front-template` FR-026, which printed empty circles with a warning in
  a filled deck, and the empty-only rule in its FR-008. It adds the "not proficient" label to the label
  rules in its FR-009, which `docs/product-spec.md` now also describes.
