---

description: "Task list for feat cards"
---

# Tasks: Feat Cards

**Input**: Design documents from `/specs/009-feat-cards/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/files.md, contracts/card.md,
contracts/messages.md, quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for validation, formula
results and the generated PDFs.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- "File contract", "card contract" and "message contract" are `contracts/files.md`, `contracts/card.md` and
  `contracts/messages.md`, and "research N" is section N of `research.md`, all in `specs/009-feat-cards/`.
- Card values come from the table in research 10. Rules are SRD 5.2.1 text, which fits on every back at full
  length. Put a line break between benefits. Test cards have no `art`.
- Existing expectations for weapon, spell and magic item cards MUST NOT change (FR-021), except the lists of
  types, folders and colours named in T003, T005 and T006.

---

## Phase 1: Setup

- [X] T001 Run `npm ci`, then check that `npm run typecheck` and `npm test` pass (`package.json` doesn't change). Outside the repository, save copies of the PDFs from `npm run cards -- --deck <deck>` for `decks/test-cards.json`, `decks/starter-wizard.json`, `decks/weapons.json`, `decks/spells-level-1.json` and `decks/magic-items.json`, to compare with in T029

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the new type, its folder, colour and icon, so that a feat with no roll can be loaded and drawn.
Adding a type to `Card` breaks type checks in several files at once, so they change together here.

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [X] T002 [P] Draw an original icon, `assets/icons/feat.svg`: a five-pointed star, following `specs/006-high-fantasy-style/contracts/icons.md`: view box `0 0 24 24`, only shapes, every fill and stroke `currentColor` or `none`. It must differ from `weapon`, `magic-item` and the eight school icons at 2.6 mm in black and white; compare them side by side in greyscale and redraw it if it looks like one of them. Don't copy an existing icon set or game
- [X] T003 In `src/schema.ts`, add `"feat"` at the end of `TYPES` and a fourth strict object to the `card` union, with the shared fields and no `typeLine`. Fields from `data-model.md`: `category`, required, one of `origin`, `general`, `fighting style`, `epic boon`; `prerequisite`, "Required. `null` means none", otherwise text that isn't blank; `actionType`, required, `action`, `bonus`, `reaction` or `null`; `activationTime`, "Optional; only when `actionType` is `null`"; `range` and `uses`, optional text. Share the nullable `actionType` field, the `activationTime` rule and `itemRoll` (which refuses a bonus written twice) with the magic item instead of copying them. Export `Feat`, and add it to `Card`. In `tests/schema.test.ts`, change the unknown-type expectation to "one of weapon, spell, magic-item, feat"
- [X] T004 In `tests/schema.test.ts`, test feats: every category; each missing required field with the message contract's wording; `prerequisite` of `null`, text and blank; `activationTime` beside an action type; `typeLine` and `attunement` refused as unknown fields; and a bonus in both the dice and a fixed formula refused
- [X] T005 In `src/icons.ts`, add `"feat"` to the card types in `ICON_NAMES` (needs T002's file). In `src/templates/frame.ts`, add `feat: "#4A0F2A"` to `BAR_COLOURS` and its type, and update the comment above it. In `tests/frame.test.ts`, add the key to the expected colour table and the test's name; the contrast tests there and in `tests/texture.test.ts` then cover it (SC-007)
- [X] T006 In `src/load.ts`, add `feat: "cards/feats"` to `FOLDERS` and to `files`, and make the "has two files" message say "two", "three" or "four" for the number found. Update `tests/load.test.ts` for the "Looked for" list of four paths in the message contract, and add a case for an ID in all four folders
- [X] T007 In `src/front.ts`, handle a feat as the card contract says. Title bar: the same words as a magic item, from shared code, except that a feat with `uses`, `actionType: null` and no `activationTime` says "No action" instead of "Always on". `typeLine`: the capitalised category and "feat", such as "Fighting style feat". Footer: `range`, then `uses`, through `inOneLine`, or an empty string with neither. No badges. `look` with bar and type icon `feat`. Add a field to `Front` holding the words for a card with no rolls: "No roll of its own" for a feat, "No roll needed" for every other type
- [X] T008 In `src/templates/card.ts`, make `drawFront` print that field instead of its own "No roll needed" (needs T007)
- [X] T009 [P] In `src/back.ts`, add the feat's part after `rules`: heading "Prerequisite" with `prerequisite` as written, left out when it is `null`
- [X] T010 [P] In `src/fit.ts`, make `fieldsIn` name the feat fields in the message contract's table "Fields named when text doesn't fit", except the `heading` of a named roll, which T022 adds
- [X] T011 In `tests/helpers/print-cards.ts`, add a `feat(changes)` builder like `magicItem`, starting from a small valid feat written in the helper and checked with `checkCard`. Fix any test that no longer type checks because `Card` has a fourth type, such as `tests/pdf-backs.test.ts`, without weakening it

**Checkpoint**: type checks and all tests pass. A deck naming a hand-written feat with no roll prints. No
supplied card exists yet.

---

## Phase 3: User Story 1 - Print a feat card (Priority: P1) 🎯 MVP

**Goal**: feats with no roll print with their kind, activation, summary, full rules and prerequisite.

**Independent Test**: `npm run cards -- --deck decks/feats.json` with the four cards of this story, and compare
each front and back with the card contract.

### Tests for User Story 1

> Write these first. T014 and T015 fail until the cards exist.

- [X] T012 [P] [US1] In `tests/front.test.ts`, test a feat's title bar for each `actionType`, for `activationTime`, for "Always on" and for "No action"; the type line of all four categories; no badges; `look`; the footers "60 ft, once, back on Initiative or a rest", "Once per turn", "60 ft" and empty; and the words for no rolls on a feat and on each other type
- [X] T013 [P] [US1] In `tests/back.test.ts`, test a feat's parts, order and wording with a `prerequisite` of text and of `null`
- [X] T014 [P] [US1] Create `tests/feats.test.ts`, modelled on `tests/magic-items.test.ts`: `decks/feats.json` loads with no errors, is blank and in order, each card gives the missing-art warning ending in `the type icon and "Feat" instead.`, and Magic Initiate, Grappler, Archery and Boon of the Night Spirit have the values in research 10. Check that Magic Initiate's rules say it can be taken more than once (FR-015), and that Archery's summary names ranged attack rolls and the 2 to add, and Grappler's names Advantage on attacks (FR-014)
- [X] T015 [P] [US1] Create `tests/pdf-feats.test.ts`, modelled on `tests/pdf-magic-items.test.ts`: the words on each of the four fronts and backs, no circles, "No roll of its own" in the rolls zone, and title bar fill `#4a0f2a` on both sides. Mix a weapon, a spell, a magic item and a feat in one deck and check their order and colours (acceptance 5)

### Implementation for User Story 1

- [X] T016 [P] [US1] Write `cards/feats/magic-initiate.json`: origin, `prerequisite: null`, `actionType: null`, no rolls. The summary covers the two cantrips and the level 1 spell cast once per Long Rest without a slot
- [X] T017 [P] [US1] Write `cards/feats/grappler.json`: general, "Level 4+, Strength or Dexterity 13+", `actionType: null`, no rolls. The summary covers damage and grapple with one hit, once per turn, and Advantage on attacks against a creature you grapple
- [X] T018 [P] [US1] Write `cards/feats/archery.json`: fighting style, "Fighting Style feature", `actionType: null`, no rolls. The summary says to add 2 to attack rolls with ranged weapons, and the tip that weapon cards don't include it (FR-012, FR-014)
- [X] T019 [P] [US1] Write `cards/feats/boon-of-the-night-spirit.json`: epic boon, "Level 19+", `actionType: "bonus"`, no rolls. The summary covers turning Invisible in Dim Light or Darkness, when it ends, and the Resistance to all damage except Psychic and Radiant
- [X] T020 [US1] Create `decks/feats.json`: name "Feats", edition "2024", `fill: false`, `back: "rules"`, with the four cards in the order of the spec's FR-023 table. Run it, look at each front and back, and make T012 to T015 pass

**Checkpoint**: story 1 works on its own and can be shown.

---

## Phase 4: User Story 2 - See what to roll (Priority: P2)

**Goal**: Alert has an Initiative circle that a filled deck fills in, and Boon of Fate shows its 2d4.

**Independent Test**: print Alert and Boon of Fate, blank and filled.

### Tests for User Story 2

- [X] T021 [US2] In `tests/schema.test.ts`, test the `named` roll: accepted on a feat with and without `formula`; `heading` missing and blank; `dice` missing; `count` refused; every existing kind still accepted on a feat; an unknown kind on a feat lists `named`; and `named` on a weapon, a spell and a magic item is refused with today's list of kinds. In `tests/front.test.ts`, test the table under "Named roll" in `data-model.md`, that dice of `1d20 + 2` print "d20 + 2", "set by the feat" on fixed `attack`, `save`, `heal` and `damage` rolls with and without a character, and that a magic item still says "set by the item". In `tests/resolve.test.ts`, test that `["DEX", "PROF"]` on a feat with DEX 2 and proficiency 2 is 4 with no `proficientWeapons`

### Implementation for User Story 2

- [X] T022 [US2] In `src/schema.ts`, add the `named` roll as a strict object: `kind` `named`, `heading` "Required" text, `dice` "Required", `formula` "Optional". Accept it with the five existing kinds in a feat's `rolls` only, still refusing a bonus written twice, and include it in the `Roll` type. In `src/fit.ts`, name `heading` first for `front rolls` when the card has a named roll
- [X] T023 [US2] In `src/front.ts`, make `describeRoll` print a named roll with its `heading`, its dice with a leading `1d20` written as `d20`, a circle and formula label if it has a formula, or else "just the dice". Extend the fixed number rule in `blankRoll` to feats, with the label "set by the feat"
- [X] T024 [US2] Write `cards/feats/alert.json` and `cards/feats/boon-of-fate.json`, starting from the examples in the file contract, with full SRD rules, and add them to `decks/feats.json` in the order of the FR-023 table. Extend `tests/feats.test.ts` with their values, all six cards in order, and that Alert's summary says the roll already includes the Proficiency Bonus. Extend `tests/pdf-feats.test.ts`: blank fronts with one circle on Alert and none on Boon of Fate; Alert's circle holding 4 for DEX +2 and proficiency +2; and, in the same filled deck, Shortbow's to hit holding 4 beside Archery (FR-012). In `tests/load.test.ts`, test that a filled deck of only Archery and Boon of Fate loads with no `character`, and that Alert asks for `modifiers.DEX` and `proficiency` but not `proficientWeapons`

**Checkpoint**: all six test cards print, blank and filled.

---

## Phase 5: User Story 3 - Add your own feat (Priority: P3)

**Goal**: someone can write a card file with no code change, and a mistake is explained.

**Independent Test**: copy a test card into a new feat and print it, then make one mistake at a time.

- [X] T025 [P] [US3] In `tests/cli.test.ts`, with `makeProject`: a new `cards/feats/` file named in a deck prints; and category "racial", no `prerequisite`, and a `named` roll on a weapon each exit with code 1, print the message contract's message with file and field, and write no PDF. Also test a 2014 feat in a 2024 deck and a character the fonts don't have in a feat's `summary` (FR-020)
- [X] T026 [P] [US3] In `tests/fit.test.ts`, test that a feat's overflow names the fields in the message contract for `front title bar` (with `activationTime`), `front rolls` (with `heading`), `front text`, `front footer` and `back rules`, and that "Fighting style feat" and an empty footer cause no problem. Fix `src/fit.ts` if a test fails
- [X] T027 [US3] Update `README.md` (FR-026): feat cards and `decks/feats.json`; named rolls, "set by the feat" and "No roll of its own" in "Read a card", and that a feat never changes the numbers on other cards, with Archery as the example; the star icon and dark wine bar in "Know the icons"; `PROF` on a feat in "Fill in a deck"; and `cards/feats/` in "Add a card", with a link to the file contract
- [X] T028 [P] [US3] In `specs/002-card-data-loader/contracts/files.md`, add the fourth type and folder, and point to the file contract for feat fields and the `named` roll. In `specs/005-filled-decks/contracts/filled-circles.md`, add a row to "What each term adds" for `PROF` on a feat (`proficiency`), and say that a formula of only whole numbers on a feat has no circle. In `specs/006-high-fantasy-style/contracts/icons.md`, add `feat` to its two tables

**Checkpoint**: all three stories work.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T029 Compare new PDFs of the five decks from T001 with the saved copies, page by page as pictures (`pdftoppm -r 100`): no pixel may differ (SC-004). Report any difference instead of accepting it
- [X] T030 [P] In `tests/pdf-feats.test.ts`, print all six cards on A4 and Letter in standard and mini size with no errors, checking page size and one sheet each (SC-001, FR-022), and once with a picture back (FR-016)
- [X] T031 [P] Update `docs/product-spec.md` (FR-026): move feats from "Planned next" to done, and add the card type to the front zones, back, visual style, data model, roll kinds (`named` and fixed numbers), folders and test cards. Update its "Last updated" line
- [X] T032 Follow `specs/009-feat-cards/quickstart.md` sections 1 to 5. Look at every front and back in colour and greyscale (constitution gate 5), including that no text is crowded and the star differs from the other icons, and fix what is wrong. Compare each card with research 10 once more (SC-002)
- [X] T033 Run `npm run typecheck` and `npm test` a last time, then report the standard and mini print tests, SC-005's 10 minute limit and SC-006 as **not done**

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)** comes first.
- **Foundational (T002 to T011)** needs setup and blocks every story.
- **Story 1** needs only the foundation.
- **Story 2** needs the foundation, and story 1's deck and test files (T014, T015, T018 and T020).
- **Story 3** comes last: its mistakes and overflow tests cover the named roll from T022, and its README covers
  all six cards.
- **Polish** needs every story.

### Within Phases

- T003 before T004 to T011. T002 before T005. T005 before T007 and T009, which use the new icon and bar.
- Type checks fail between T003 and T011, because every use of `Card` has to handle the new type. Run them at
  the end of the phase.
- T012 to T015 before T016 to T020. T021 before T022, T022 before T023, and T023 before T024.

## Parallel Examples

```text
Foundation, after T003 and T005:  T009 (back.ts) and T010 (fit.ts)
Story 1 tests:                    T012, T013, T014 and T015
Story 1 cards:                    T016, T017, T018 and T019
Story 3:                          T025, T026 and T028
Polish:                           T030 and T031
```

## Implementation Strategy

- **MVP**: setup, foundation and story 1. Feats with no roll print, which is most of them.
- **Then**: story 2 (named rolls) and story 3 (messages and documents), stopping at each checkpoint to run the
  tests.
- Commit after each phase, and don't print any card for use until the paper tests pass.
