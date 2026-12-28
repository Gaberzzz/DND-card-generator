---

description: "Task list for class feature cards"
---

# Tasks: Class Feature Cards

**Input**: Design documents from `/specs/010-class-feature-cards/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/files.md, contracts/card.md,
contracts/messages.md, quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for validation, formula
results and the generated PDFs.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- "File contract", "card contract" and "message contract" are `contracts/files.md`, `contracts/card.md` and
  `contracts/messages.md`, and "research N" is section N of `research.md`, all in `specs/010-class-feature-cards/`.
- Card values come from the table in research 11. Rules are SRD 5.2.1 text, or an original summary where the
  full text doesn't fit the back, as for Rage. Put a line break between benefits. Test cards have no `art`.
- Existing expectations for weapon, spell, magic item and feat cards MUST NOT change (FR-024), except the lists
  of types, folders, terms and colours named in T003, T006 and T007.

---

## Phase 1: Setup

- [ ] T001 Run `npm ci`, then check that `npm run typecheck` and `npm test` pass (296 tests on 2026-12-28; `package.json` doesn't change). Outside the repository, save copies of the PDFs from `npm run cards -- --deck <deck>` for `decks/test-cards.json`, `decks/starter-wizard.json`, `decks/weapons.json`, `decks/spells-level-1.json`, `decks/magic-items.json` and `decks/feats.json`, to compare with in T033

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the new type, its folder, colour and icon, so that a class feature with no level circle can be
loaded and drawn. Adding a type to `Card` breaks type checks in several files at once, so they change together
here.

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [ ] T002 [P] Draw an original icon, `assets/icons/class-feature.svg`: three solid bars rising from left to right, like steps (research 10), following `specs/006-high-fantasy-style/contracts/icons.md`: view box `0 0 24 24`, only shapes, every fill and stroke `currentColor` or `none`. It must differ from `weapon`, `magic-item`, `feat`, the eight school icons and the `action`, `bonus` and `reaction` icons at 2.6 mm in black and white; compare them side by side in greyscale and redraw it if it looks like one of them. Don't copy an existing icon set or game
- [ ] T003 In `src/schema.ts`, add `"class-feature"` at the end of `TYPES`, a `CLASSES` list of the twelve SRD classes (`barbarian`, `bard`, `cleric`, `druid`, `fighter`, `monk`, `paladin`, `ranger`, `rogue`, `sorcerer`, `warlock`, `wizard`), and a fifth strict object in the `card` union with the shared fields and no `typeLine`. Fields from `data-model.md`: `class`, "Required", one of `CLASSES`; `subclass`, "Required. `null` means the class itself", otherwise text that isn't blank, with the message "text that isn't blank, or null if it belongs to the class itself"; `level`, "whole number, 1 to 20", required; `actionType`, required, `action`, `bonus`, `reaction` or `null`; `activationTime`, "Optional; only when `actionType` is `null`"; `range`, `uses` and `scaling`, optional text; `rolls`, 0 to 2 of the kinds a feat accepts, through `bonusOnce`. Share `activation`, `timeFits` and the feat roll list instead of copying them. Export `ClassFeature` and add it to `Card`. In `tests/schema.test.ts`, change the unknown-type expectation to "one of weapon, spell, magic-item, feat, class-feature"
- [ ] T004 In `tests/schema.test.ts`, test class features: every class; each missing required field with the message contract's wording; class "artificer"; `subclass` of `null`, text and blank; `level` of 0, 1, 20, 21 and 1.5; `activationTime` beside an action type; `typeLine`, `category` and `prerequisite` refused as unknown fields; a `named` roll accepted; and a bonus in both the dice and a fixed formula refused
- [ ] T005 In `src/icons.ts`, add `"class-feature"` to the card types in `ICON_NAMES` (needs T002's file). In `src/templates/frame.ts`, add `"class-feature": "#28104A"` to `BAR_COLOURS` and update the comment above it. In `tests/frame.test.ts`, add the key to the expected colour table and the test's name; the contrast tests there and in `tests/texture.test.ts` then cover it (SC-007). In `tests/icons.test.ts`, add the name wherever the list of icons is checked
- [ ] T006 In `src/load.ts`, add `"class-feature": "cards/class-features"` to `FOLDERS` and to `files`, and make the "has two files" message count up to "five". Update `tests/load.test.ts` for the "Looked for" list of five paths in the message contract, and add a case for an ID in all five folders
- [ ] T007 In `src/front.ts`, handle a class feature as the card contract says. Action words: the feat's rule, so "No action" with `uses` and "Always on" without when `actionType` is `null` and there is no `activationTime`. `typeLine`: "Level `level` `Class`", with ", `subclass`" when it isn't `null`, such as "Level 3 Fighter, Champion". Footer: `range`, then `uses`, through `inOneLine`. No badges. `noRolls`: "No roll of its own". `look` with bar and type icon `class-feature`. `artLabel`: "Class feature". Extend the fixed number rule in `blankRoll` to class features, with the label "set by the feature". Where code tests `card.type === "feat"` for these rules, test for either type
- [ ] T008 [P] In `src/back.ts`, add the class feature's part after `rules`: heading "By level" with `scaling` as written, left out when there is no `scaling`
- [ ] T009 [P] In `src/fit.ts`, make `fieldsIn` name the class feature fields in the message contract's table "Fields named when text doesn't fit": `front type line` gives `subclass` if it is text and `activationTime` if it has one; `front text` gives `summary`, `scaling` and `tip`, those it has; `front footer` gives `range` and `uses`; `back rules` gives `rules` and `scaling`
- [ ] T010 In `tests/helpers/print-cards.ts`, add a `classFeature(changes)` builder like `feat`, starting from a small valid class feature written in the helper and checked with `checkCard`. Fix any test that no longer type checks because `Card` has a fifth type, without weakening it

**Checkpoint**: type checks and all tests pass. A deck naming a hand-written class feature with no roll prints.
No supplied card exists yet.

---

## Phase 3: User Story 1 - Print a class feature card (Priority: P1) 🎯 MVP

**Goal**: class features with no level circle print with their class, level, subclass, activation, summary,
By level line, uses and full rules.

**Independent Test**: `npm run cards -- --deck decks/class-features.json` with the three cards of this story,
and compare each front and back with the card contract.

### Tests for User Story 1

> Write these first. T014 and T015 fail until the cards exist.

- [ ] T011 [P] [US1] In `tests/front.test.ts`, test a class feature's action words for each `actionType`, for `activationTime`, for "Always on" and for "No action"; the type lines "Level 1 Barbarian", "Level 5 Rogue" and "Level 3 Fighter, Champion"; no badges; `look`; "No roll of its own"; the art label "Class feature"; the text lines in order (summary, save result, "By level: …", "Tip: …"), with and without `scaling`; and the footers "60 ft, uses equal to CHA modifier, min 1, per Long Rest", "Once per turn" and empty. Test that a feat and every other type keep their text lines, words for no rolls and art labels
- [ ] T012 [P] [US1] In `tests/back.test.ts`, test a class feature's parts, order and wording with and without `scaling`
- [ ] T013 [P] [US1] Create `tests/class-features.test.ts`, modelled on `tests/feats.test.ts`: `decks/class-features.json` loads with no errors, is blank and in order, each card gives the missing-art warning ending in `the type icon and "Class feature" instead.`, and Rage, Uncanny Dodge and Improved Critical have the values in research 11: class, subclass, level, `actionType`, `uses` and `scaling`. Check that Improved Critical's summary names attack rolls with weapons and Unarmed Strikes and the 19 or 20 (FR-017), and that Rage's `scaling` gives "+3 at 9, +4 at 16" and its uses at 3, 6, 12 and 17
- [ ] T014 [P] [US1] Create `tests/pdf-class-features.test.ts`, modelled on `tests/pdf-feats.test.ts`: the words on each of the three fronts and backs, no circles, "No roll of its own" in the rolls zone, "By level" on Rage's front and back, and title bar fill `#28104a` on both sides. Mix a weapon, a spell, a magic item, a feat and a class feature in one deck and check their order and colours (acceptance 5)

### Implementation for User Story 1

- [ ] T015 [P] [US1] Write `cards/class-features/rage.json`: barbarian, `subclass: null`, level 1, `actionType: "bonus"`, no rolls. Summary, about 140 characters: Resistance to Bludgeoning, Piercing and Slashing damage, Advantage on Strength checks and saves, bonus damage on Strength attacks, no spells. `uses`: "2 uses, one back on a Short Rest". `scaling`: damage +2, +3 at 9, +4 at 16, and uses 3 at 3, 4 at 6, 5 at 12, 6 at 17. `rules`: an original summary of the SRD text of about 900 characters, which research 11 found fills two thirds of the back, including Heavy armor, Concentration, how it lasts and how it is extended
- [ ] T016 [P] [US1] Write `cards/class-features/uncanny-dodge.json`: rogue, `subclass: null`, level 5, `actionType: "reaction"`, no rolls. The summary says to halve the damage of an attack that hits you from an attacker you can see. SRD rules in full
- [ ] T017 [P] [US1] Write `cards/class-features/improved-critical.json`: fighter, `subclass: "Champion"`, level 3, `actionType: null`, no `uses`, no rolls. The summary says attack rolls with weapons and Unarmed Strikes score a Critical Hit on a 19 or 20, and the tip that weapon cards don't show it (FR-015, FR-017). SRD rules in full
- [ ] T018 [US1] Create `decks/class-features.json`: name "Class features", edition "2024", `fill: false`, `back: "rules"`, with the three cards in the order of the spec's FR-026 table. Run it, look at each front and back, and make T011 to T014 pass

**Checkpoint**: story 1 works on its own and can be shown.

---

## Phase 4: User Story 2 - See what to roll at your level (Priority: P2)

**Goal**: Second Wind has a class level circle that a filled deck fills in, and Sneak Attack and Bardic
Inspiration show their dice and how they grow.

**Independent Test**: print Second Wind, Sneak Attack and Bardic Inspiration, blank and filled for a Fighter 3 /
Rogue 2 and a Bard 5.

### Tests for User Story 2

- [ ] T019 [US2] In `tests/schema.test.ts`, test `LEVEL`: accepted in a class feature's formula; refused on a weapon, a spell, a magic item and a feat with `"LEVEL" can only be used on a class feature.`; and an unknown term on a class feature lists `LEVEL`, while the list on other types doesn't change. Test `character.classLevels`: left out; one class; several; 0, 21 and 1.5 refused with "a whole number from 1 to 20"; "artificer" refused as an unknown field; and a total of 23 refused on `character.classLevels` with "adds up to 23, but a character has at most 20 levels.", even beside a wrong level. In `tests/front.test.ts`, test the labels in `data-model.md`'s table ("FIGHTER LEVEL", "WIS + MONK LEVEL") and that a filled deck doesn't change dice, `uses` or `scaling`. In `tests/resolve.test.ts`, test `["LEVEL"]` on a Fighter card with `classLevels: { "fighter": 3, "rogue": 2 }` is 3, and `["DEX", "PROF", "LEVEL"]` on a Rogue card adds all three with no `proficientWeapons`. In `tests/load.test.ts`, test that a filled deck with a `LEVEL` card and no level in its class reports `character.classLevels.fighter: missing. A filled deck needs it for Second Wind.`, and that a blank deck with the same card loads

### Implementation for User Story 2

- [ ] T020 [US2] In `src/schema.ts`, build the formula term check twice: with `LEVEL` for class feature rolls, and without it for every other type, where `LEVEL` gets the message contract's own message. Add `classLevels` to `character`: a strict group with one optional whole number from 1 to 20 for each of `CLASSES`, and a rule between fields, run even when a level is wrong, refusing a total above 20 with the message contract's wording. Export the `Term` type with `LEVEL`
- [ ] T021 [US2] In `src/resolve.ts`, make `resolveFormula` add `character.classLevels[card.class]` for `LEVEL`, through `need`, so a missing one is a bug message. In `src/load.ts`, make `missingFields` ask for `classLevels.<class>` for `LEVEL` on a class feature. In `src/front.ts`, give `formulaLabel` the card, so `LEVEL` prints as the class in capitals followed by "LEVEL"
- [ ] T022 [P] [US2] Write `cards/class-features/second-wind.json` from the file contract's example: fighter, level 1, `actionType: "bonus"`, one `heal` roll of `1d10` with formula `["LEVEL"]`, `uses` "2 uses, one back on a Short Rest", `scaling` "3 uses at 4, 4 uses at 10.", and SRD rules in full
- [ ] T023 [P] [US2] Write `cards/class-features/sneak-attack.json` from the file contract's example: rogue, level 1, `actionType: null`, one `named` roll "Extra damage" of `1d6` with no formula, `uses` "Once per turn", `scaling` "+1d6 at every odd Rogue level: 2d6 at 3, 3d6 at 5 … 10d6 at 19.", a summary of about 140 characters covering once per turn, Finesse or Ranged weapon, Advantage or an ally next to the target without Disadvantage, and SRD rules in full
- [ ] T024 [P] [US2] Write `cards/class-features/bardic-inspiration.json`: bard, level 1, `actionType: "bonus"`, `range` "60 ft", one `named` roll "Inspiration die" of `1d6` with no formula, `uses` "uses equal to CHA modifier, min 1, per Long Rest", `scaling` "d8 at 5, d10 at 10, d12 at 15.", a summary covering giving the die to a creature who can see or hear you and adding it to a failed d20 Test within the hour, and SRD rules in full without Font of Inspiration
- [ ] T025 [US2] Add the three cards to `decks/class-features.json` so all six are in the order of the FR-026 table. Extend `tests/class-features.test.ts` with their values from research 11 and all six cards in order. Extend `tests/pdf-class-features.test.ts`: blank fronts with one circle labelled "FIGHTER LEVEL" on Second Wind and none on Sneak Attack and Bardic Inspiration; in a deck filled for `classLevels: { "fighter": 3, "rogue": 2 }`, Second Wind's circle holding 3 and Sneak Attack still printing `1d6` and its By level line; and a filled deck of only Rage, Uncanny Dodge and Improved Critical with no `character` printing (acceptance 6)

**Checkpoint**: all six test cards print, blank and filled.

---

## Phase 5: User Story 3 - Add your own class feature (Priority: P3)

**Goal**: someone can write a card file with no code change, and a mistake is explained.

**Independent Test**: copy a test card into a new class feature and print it, then make one mistake at a time.

- [ ] T026 [P] [US3] In `tests/cli.test.ts`, with `makeProject`: a new `cards/class-features/` file named in a deck prints; and class "artificer", no `subclass`, level 21, `LEVEL` in a weapon's formula and class levels adding up to 23 each exit with code 1, print the message contract's message with file and field, and write no PDF. Also test a 2014 class feature in a 2024 deck and a character the fonts don't have in a class feature's `summary` (FR-023)
- [ ] T027 [P] [US3] In `tests/fit.test.ts`, test that a class feature's overflow names the fields in the message contract for `front type line` (with a long `subclass` and with `activationTime`), `front rolls` (with `heading`), `front text` (with `scaling`), `front footer` and `back rules` (with `scaling`), and that "Level 3 Fighter, Champion" and an empty footer cause no problem. Fix `src/fit.ts` if a test fails
- [ ] T028 [US3] Update `README.md` (FR-029): class feature cards and `decks/class-features.json`; "set by the feature", the By level line and that a filled deck doesn't change dice or uses in "Read a card", and that a feature never changes the numbers on other cards, with Improved Critical as the example; the rising bars icon and deep indigo bar in "Know the icons"; `classLevels` and `LEVEL` in "Fill in a deck", with a multiclass example; and `cards/class-features/` in "Add a card", with a link to the file contract
- [ ] T029 [P] [US3] In `specs/002-card-data-loader/contracts/files.md`, add the fifth type and folder, and point to the file contract for class feature fields and `LEVEL`. In `specs/005-filled-decks/contracts/filled-circles.md`, add rows to "What each term adds" for `LEVEL` on a class feature (`classLevels.<class>`) and `PROF` on a class feature (`proficiency`), and say that a formula of only whole numbers on a class feature has no circle. In `specs/006-high-fantasy-style/contracts/icons.md`, add `class-feature` to its two tables

**Checkpoint**: all three stories work.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T030 [P] In `tests/pdf-class-features.test.ts`, print all six cards on A4 and Letter in standard and mini size with no errors, checking page size and one sheet each (SC-001, FR-025), and once with a picture back (FR-019)
- [ ] T031 [P] Update `docs/product-spec.md` (FR-029): move class features from "Planned next" to done, and add the card type to the front zones, back, visual style, shared card fields, data model, formula terms (`LEVEL`), the deck example and its notes (`classLevels`), folders, errors and test cards. Update its "Last updated" line
- [ ] T032 Follow `specs/010-class-feature-cards/quickstart.md` sections 1 to 5. Look at every front and back in colour and greyscale (constitution gate 5), including that no text is crowded and the rising bars differ from the other icons, and fix what is wrong. Compare each card with research 11 once more (SC-002)
- [ ] T033 Compare new PDFs of the six decks from T001 with the saved copies, page by page as pictures (`pdftoppm -r 100`): no pixel may differ (SC-004). Report any difference instead of accepting it
- [ ] T034 Run `npm run typecheck` and `npm test` a last time, then report the standard and mini print tests, SC-005's 10 minute limit and SC-006 as **not done**

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)** comes first.
- **Foundational (T002 to T010)** needs setup and blocks every story.
- **Story 1** needs only the foundation.
- **Story 2** needs the foundation, and story 1's deck and test files (T013, T014 and T018).
- **Story 3** comes last: its mistakes and overflow tests cover `LEVEL` and `classLevels` from T020, and its
  README covers all six cards.
- **Polish** needs every story.

### Within Phases

- T003 before T004 to T010. T002 before T005. T005 before T007 and T008, which use the new icon and bar.
- Type checks fail between T003 and T010, because every use of `Card` has to handle the new type. Run them at
  the end of the phase.
- T011 to T014 before T015 to T018. T019 before T020, T020 before T021, T021 before T022 to T024, and those
  before T025.

## Parallel Examples

```text
Foundation, after T003 and T005:  T008 (back.ts) and T009 (fit.ts)
Story 1 tests:                    T011, T012, T013 and T014
Story 1 cards:                    T015, T016 and T017
Story 2 cards:                    T022, T023 and T024
Story 3:                          T026, T027 and T029
Polish:                           T030 and T031
```

## Implementation Strategy

- **MVP**: setup, foundation and story 1. Class features with no level circle print, with their By level line.
- **Then**: story 2 (`LEVEL`, class levels and the dice cards) and story 3 (messages and documents), stopping at
  each checkpoint to run the tests.
- Commit after each phase, and don't print any card for use until the paper tests pass.
