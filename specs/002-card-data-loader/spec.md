# Feature Specification: Card Data, Loader and Test Cards

**Feature Branch**: `claude/determined-rubin-fuuwwy`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Build step 2 from docs/product-spec.md: the schema, loader and six test cards. Leave the other steps out."

This feature defines what a card file and a deck file contain, checks them, and adds the first six
real cards. Running the tool on a deck checks it and lists its cards. It doesn't make card PDFs yet,
because there is no card design to print.

**In scope**: card and deck formats, finding the cards a deck names, all checks that need only the
data, error and warning messages, the six test cards, one deck that uses them, and the SRD credit.

**Out of scope**: card fronts and circles (step 3), card backs and overflow checks (step 4),
calculating circle numbers (step 5), and frame art, icons and colours (step 6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Check a deck of real cards (Priority: P1)

Someone runs the tool on the supplied deck of six test cards. It tells them the deck is valid, and
lists the cards, how many there are and how many sheets they will need.

**Why this priority**: every later step draws these cards, so the data has to exist and load
correctly first.

**Independent Test**: run the tool on the supplied deck, and compare the six card files with the
product spec's test card table.

**Acceptance Scenarios**:

1. **Given** the supplied deck, **When** the user checks it, **Then** the run succeeds and lists all
   six cards in deck order with their quantities, a total of 6 cards and 1 sheet.
2. **Given** a deck with quantities of 4 and 6, **When** the user checks it, **Then** the total is
   10 cards and 2 sheets.
3. **Given** a valid deck, **When** the check finishes, **Then** no PDF has been written or changed,
   and the message says that printing cards isn't available yet.
4. **Given** the test cards have no art, **When** the deck is checked, **Then** a warning names the
   cards that will use a type icon, and the run still succeeds.

---

### User Story 2 - Find a mistake before it prints (Priority: P2)

Someone makes a mistake in a card or deck file. The tool stops and says which file and field is
wrong and what belongs there, so they can fix it without reading the code.

**Why this priority**: a mistake found on screen is free, while one found on paper wastes ink and
card stock.

**Independent Test**: make one mistake at a time in a copy of a valid deck or card, and check that
each run fails and names the right file and field.

**Acceptance Scenarios**:

1. **Given** a card with no name, **When** its deck is checked, **Then** the run fails and the message
   gives the card file and the `name` field.
2. **Given** a roll whose formula contains `STRENGTH`, **When** its deck is checked, **Then** the run
   fails and the message gives the file, the exact place in the formula and the accepted terms.
3. **Given** two mistakes in one card and one in another, **When** the deck is checked, **Then** one
   run reports all three.
4. **Given** a 2024 deck that names a 2014 card, **When** it is checked, **Then** the run fails and
   names the card and both editions.
5. **Given** a filled deck with Burning Hands and no spellcasting ability, **When** it is checked,
   **Then** the run fails and names the missing field and the card that needs it.

---

### User Story 3 - Add a card without touching the code (Priority: P3)

Someone adds a weapon or spell by writing one new card file and naming it in a deck.

**Why this priority**: the cards are only useful at the table if a player can add the ones their
character has. It depends on the format and messages from the first two stories.

**Independent Test**: copy a test card, change its ID, name and values, add it to a deck, and check
the deck.

**Acceptance Scenarios**:

1. **Given** a valid new card file, **When** a deck names its ID, **Then** the card appears in the
   list with no other change to the project.
2. **Given** a broken card file that the deck doesn't name, **When** the deck is checked, **Then**
   the run still succeeds.

---

### Edge Cases

- **File can't be read**: a deck file that is missing or isn't valid JSON is an error naming the
  file. So is a named card file that isn't valid JSON.
- **Misspelt optional field**: `tips` instead of `tip` is an error, not a tip that silently vanishes.
- **Card with no rolls**: valid, because some spells have nothing to roll.
- **Card listed twice in a deck**: an error that says to use the quantity instead.
- **Empty deck, or a quantity of 0**: an error.
- **Ability score typed as a modifier**, such as 16 instead of 3: an error giving the accepted range.
- **Blank deck with a character**: the character is still checked for wrong values, but nothing has
  to be present.
- **Non-proficient weapon in a filled deck**: valid when the proficient weapon list is present, even
  if it is empty.
- **Art file named but not there**: a warning, because the card is still usable.
- **Deck and calibration deck both requested, or neither**: an error naming both options.

## Requirements *(mandatory)*

### Functional Requirements

**Finding cards**

- **FR-001**: Users MUST be able to check a deck with `--deck` and the path of a deck file.
- **FR-002**: Each card MUST be one file named after its ID, such as `longsword.json`, in
  `cards/weapons/` or `cards/spells/`. A file whose ID or type doesn't match its name and folder is
  an error when a deck names it.
- **FR-003**: IDs MUST use only lower-case letters, digits and single hyphens between them.
- **FR-004**: An ID that has no card file, or has one in both folders, MUST be an error.
- **FR-005**: Only the cards a deck names MUST be checked. Other card files MUST NOT affect the run.

**Card format**

- **FR-006**: Cards MUST use the field names and meanings in the product spec's data model, with
  these fields required or optional:

  | Part | Required | Optional |
  | --- | --- | --- |
  | Every card | `id`, `type`, `edition`, `name`, `typeLine`, `summary`, `rules`, `rolls` | `tip`, `art` |
  | Weapon | `actionType`, `range`, `properties` | `altDamage`, `mastery` |
  | Spell | `level`, `school`, `castingTime`, `range`, `duration`, `concentration`, `ritual`, `components` | `actionType`, `area`, `scaling` |

- **FR-007**: These values MUST be limited as follows:

  | Field | Accepts |
  | --- | --- |
  | `type` | `weapon`, `spell` |
  | `edition` | `2014`, `2024` |
  | `actionType` | `action`, `bonus`, `reaction`. A spell leaves it out only when casting takes longer |
  | `level` | 0 to 9, where 0 is a cantrip |
  | `school` | the eight schools in the product spec |
  | Weapon `range` | `normal` in whole feet above 0, and `long` as a larger number or `null` |
  | `properties` | any of `ammunition`, `finesse`, `heavy`, `light`, `loading`, `reach`, `thrown`, `two-handed`, `versatile`, or an empty list |
  | `altDamage` | a label and dice |
  | `mastery` | a name and text |
  | `components` | yes or no for `v` and `s`, and the material text or `null` for `m` |

- **FR-008**: A card MUST have 0 to 2 rolls, each with these fields:

  | `kind` | Required | Optional |
  | --- | --- | --- |
  | `attack` | `formula` | none |
  | `damage` | `dice`, `damageType` | `formula`, `count` with `countLabel` |
  | `save` | `ability`, `onSuccess` (`half` or `none`), `formula` | none |
  | `heal` | `dice`, `formula` | `count` with `countLabel` |
  | `auto` | `dice`, `damageType` | `count` with `countLabel` |

- **FR-009**: Formulas MUST be a non-empty list of the product spec's formula terms and whole
  numbers. A saving throw's `ability` MUST be one of the six abilities.
- **FR-010**: Dice MUST be written as a number of d4, d6, d8, d10, d12 or d20, with an optional
  fixed number added, such as `1d8` or `1d4 + 1`. `damageType` MUST be one of the 13 damage types in
  the rules. `count` MUST be 2 or more, and `count` and `countLabel` MUST appear together.
- **FR-011**: Card files MUST have no place for a value that belongs to one character.

**Deck format**

- **FR-012**: A deck MUST have a `name`, an `edition` and at least one entry in `cards`. Each entry
  has a card `id` and a `qty` of 1 or more, which is 1 if left out. A card listed twice is an error.
- **FR-013**: A deck MAY set `fill` (default `false`), `back` (`rules`, the default, or `art`) and
  `character`.
- **FR-014**: In `character`, ability modifiers MUST be whole numbers from −5 to 10, `proficiency`
  MUST be from 2 to 6, `spellAbility` MUST be one of the six abilities, and each ID in
  `proficientWeapons` MUST be a weapon card that exists.
- **FR-015**: With `fill: true`, the character MUST have every value its cards' formulas use:

  | Formula term | Needs |
  | --- | --- |
  | An ability, such as `STR` | that modifier |
  | `FINESSE` | the STR and DEX modifiers |
  | `SPELL` | `spellAbility` and that ability's modifier |
  | `PROF` | `proficiency`, and on a weapon also `proficientWeapons` |

- **FR-016**: Every card's edition MUST match its deck's edition.

**Checking and messages**

- **FR-017**: Fields that aren't part of the format, wrong value types and blank required text MUST
  be errors.
- **FR-018**: Each error MUST name the file, the field where there is one, including its place in a
  list, and what is wrong. It MUST give the accepted values where there is a fixed set or range.
- **FR-019**: One run MUST report every error it can find, not only the first. A file that can't be
  read is reported once, and the rest are still checked.
- **FR-020**: A run with any error MUST fail with a non-zero exit code. A run with only warnings MUST
  succeed.
- **FR-021**: A card with no art, or whose art file doesn't exist, MUST be named in a warning that
  says a type icon will be used. The warning MUST tell the two cases apart. Art paths start from the
  project folder.
- **FR-022**: A successful run MUST show the deck's name, its cards in deck order with quantities,
  the total number of cards and the number of sheets, at nine cards per sheet.
- **FR-023**: A deck run MUST NOT write or change any PDF in this step, and a successful one MUST say
  that printing cards isn't available yet. Print options given with a deck MUST still be checked.
- **FR-024**: `--deck` with `--calibrate`, or neither of them, MUST be an error. The calibration deck
  MUST otherwise work exactly as before.
- **FR-025**: The same files MUST always give the same messages in the same order, and a run MUST NOT
  need network access.

**Content**

- **FR-026**: The project MUST include Longsword, Shortbow, Fire Bolt, Burning Hands, Cure Wounds and
  Magic Missile for the 2024 rules, with the values in the product spec's test card table, and one
  blank deck, `decks/test-cards.json`, with one of each.
- **FR-027**: Rules text MUST come from SRD 5.2.1 or be an original summary of it.
- **FR-028**: The README MUST carry the CC-BY-4.0 credit for SRD content. It MUST also explain how to
  check a deck and add a card.

### Key Entities

- **Card**: the rules for one weapon or spell. It has an ID, a type, an edition, front text, back
  text and up to two rolls. It never holds a character's numbers.
- **Roll**: one thing the player rolls or a target saves against. Its kind decides which fields it
  has, and its formula says what goes in the circle.
- **Deck**: a named, ordered list of cards and quantities for one edition, with settings for filling
  circles and for the back.
- **Character**: ability modifiers, proficiency bonus, spellcasting ability and proficient weapons.
  It belongs to a deck.
- **Problem**: an error, which stops the run, or a warning, which doesn't. It names a file and,
  where there is one, a field.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The supplied deck passes with no errors, and all six cards match every value in the
  product spec's test card table.
- **SC-002**: The six cards use all five roll kinds at least once.
- **SC-003**: Each kind of mistake this spec calls an error is caught in a test that makes only that
  mistake, and the message names the right file and field.
- **SC-004**: A deck with mistakes in several files needs only one run to list them all, except those
  hidden by a file that can't be read.
- **SC-005**: A seventh card of either type can be added and listed with one new file and one new
  deck entry, and no code change.
- **SC-006**: No deck run creates or changes a PDF, whether it succeeds or fails.
- **SC-007**: Checking a deck of 100 different cards takes under 2 seconds on an ordinary laptop.

## Assumptions

- **Checking only**: until step 3 there is no card design, so a deck run makes no PDF. Numbered boxes
  under a real deck's name could be mistaken for cards.
- **Filled decks**: this step checks that a filled deck has the numbers it needs, because that is
  part of the deck format. Working out the circle values is step 5.
- **Low-resolution art**: the 300 dpi warning waits until a step draws art, and no card here has any.
- **Text length**: whether text fits its zone is checked in step 4. The test cards' text is kept
  short, and may be shortened further then.
- **Picture backs**: `"back": "art"` is accepted, but the product spec doesn't say which picture it
  uses. Step 4 has to settle that.
- **Number ranges**: −5 to 10 covers every ability score from 1 to 30, and 2 to 6 covers proficiency
  at every character level.
- **Trusted wording**: the tool can't tell whether rules text or damage values match the rulebook.
  The test cards are compared with SRD 5.2.1 by hand.
- **No visible card layout changes**, so this step needs no new print test. The physical test from
  step 1 is still not done.
- **Dependencies**: the project constitution v1.1.0, `docs/product-spec.md` and
  `specs/001-print-layout-calibration`. This spec replaces that feature's rule that `--deck` is
  always refused.
