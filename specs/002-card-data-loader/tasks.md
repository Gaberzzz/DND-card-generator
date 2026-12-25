---

description: "Task list for card data, the loader and the test cards"
---

# Tasks: Card Data, Loader and Test Cards

**Input**: Design documents from `/specs/002-card-data-loader/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/files.md, contracts/cli.md,
quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for validation
and a test card for each roll kind, and SC-003 requires a test for each kind of mistake.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- "Files contract" is `contracts/files.md` and "command contract" is `contracts/cli.md`, both in
  `specs/002-card-data-loader/`.

---

## Phase 1: Setup

- [ ] T001 Run `npm install --save-exact zod@4.6.7` to update `package.json` and `package-lock.json`. Check that `npm run typecheck` and `npm test` still pass before changing anything else

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the card and deck formats, which every story uses

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [ ] T002 Write failing tests in `tests/schema.test.ts` that valid data is accepted: the product spec's Longsword, Burning Hands and deck examples; a card with no rolls; a spell without `actionType`; `long: null` and `m: null`; dice `1d8`, `1d4 + 1` and `1d4+1`; all five roll kinds with only required fields and with all optional ones; a blank `art` treated as no art. Check the deck defaults: `fill` `false`, `back` `rules`, `qty` 1
- [ ] T003 Implement `src/schema.ts` with `zod`: strict objects for every table in the files contract, weapon or spell chosen by `type`, and rolls chosen by `kind`. Follow the general rules in `data-model.md`: text has "at least one character that isn't a space", numbers are "whole numbers only", and optional fields are "left out, not `null`". Export the `Card`, `Weapon`, `Spell`, `Roll`, `Deck` and `Character` types taken from the schemas. Use one custom check for a formula term (`research.md`, decision 4). Makes T002 pass

**Checkpoint**: valid cards and decks are accepted and typed, without reading any file

---

## Phase 3: User Story 1 - Check a deck of real cards (Priority: P1) 🎯 MVP

**Goal**: `npm run cards -- --deck decks/test-cards.json` lists six real cards and makes no PDF.

**Independent Test**: run that command, and compare the six card files with the product spec's test
card table.

### Tests for User Story 1

> Write these first and make sure they fail before implementation.

- [ ] T004 [P] [US1] Write `tests/test-cards.test.ts`: load `decks/test-cards.json` from the project folder and check there are no errors; six cards in the order of the product spec's table, one of each; every value in the "Test cards" table of `data-model.md`; all five roll kinds used at least once; and one warning per card, because none has art
- [ ] T005 [P] [US1] Add failing tests to `tests/impose.test.ts` for `sheetCount`: 1, 9, 10 and 18 cards need 1, 1, 2 and 2 sheets, and 1000000000 cards returns at once
- [ ] T006 [P] [US1] Change `tests/options.test.ts`: `--deck decks/a.json` is accepted; `--deck` with `--calibrate`, and neither of them, are errors naming both; `--deck` without a path or given twice is an error; wrong print options are still rejected with `--deck`. Replace the "isn't supported yet" test, and expect `--deck` in the list of options
- [ ] T007 [P] [US1] Create `tests/helpers/project.ts`, which makes a temporary folder holding copies of the real `cards/` and `decks/`, lets a test change or add a file, and deletes the folder afterwards
- [ ] T008 [US1] Add failing tests to `tests/cli.test.ts` using `tests/helpers/project.ts`: the supplied deck exits 0 and prints its name, all six names in order, "6 cards", "1 sheet" and that printing isn't available yet; quantities of 4 and 6 give "10 cards" and "2 sheets"; no file is created, including with `--out x.pdf`; an existing `out/test-cards.pdf` keeps its bytes; art warnings go to standard error (depends on T007)

### Implementation for User Story 1

- [ ] T009 [P] [US1] Write `cards/weapons/longsword.json` and `cards/weapons/shortbow.json` with the values in the "Test cards" table of `data-model.md`. Longsword's Sap: on a hit, the target has Disadvantage on its next attack roll before your next turn starts. Shortbow's Vex: on a hit that deals damage, you have Advantage on your next attack roll against that target before the end of your next turn. Keep front text to one or two short sentences
- [ ] T010 [P] [US1] Write `cards/spells/fire-bolt.json`, `cards/spells/burning-hands.json`, `cards/spells/cure-wounds.json` and `cards/spells/magic-missile.json` with the values in the same table. Use short original summaries of SRD 5.2.1. Fire Bolt and Burning Hands also ignite flammable objects nobody is wearing or carrying. Magic Missile's darts strike at the same time and can hit one target or several
- [ ] T011 [P] [US1] Write `decks/test-cards.json`: name "Test cards", edition `2024`, `fill` `false`, `back` `rules`, and one of each card in the product spec's order
- [ ] T012 [P] [US1] Add `sheetCount(count)` to `src/impose.ts` and use it in `splitSheets`. Makes T005 pass
- [ ] T013 [P] [US1] Change `src/options.ts` to require exactly one of `--deck <path>` and `--calibrate`, checking all print options either way. The result must show which was chosen, and `--out` has a default only for the calibration deck. Makes T006 pass
- [ ] T014 [US1] Implement `loadDeck(path, folder)` in `src/load.ts`, returning the "Load result" in `data-model.md`. Read the deck, list both card folders once and match `<id>.json` exactly, read only the named cards, and check each against `src/schema.ts`. Any failure becomes an error, with simple wording for now. Warn when a card has no art or its art file doesn't exist, with different messages. Makes T004 pass (depends on T003, T009 to T011)
- [ ] T015 [US1] Change `src/cli.ts` to run the deck check or the calibration deck. For a deck, print `Warning:` lines and then `Error:` lines to standard error, and the card list from the command contract to standard output only if there are no errors. Exit 1 on any error. Write no files. Makes T008 pass (depends on T012, T013, T014)

**Checkpoint**: the supplied deck can be checked, and the calibration deck works as before

---

## Phase 4: User Story 2 - Find a mistake before it prints (Priority: P2)

**Goal**: every mistake is caught, and one run lists them all with the file, field and accepted values.

**Independent Test**: make one mistake at a time in a valid project, and check the exit code, file and
field.

### Tests for User Story 2

- [ ] T016 [P] [US2] Add failing tests to `tests/schema.test.ts`, one mistake each, that check the field path and message for every row of the files contract: missing, blank, wrong type and unknown fields, including fields inside rolls, `range`, `components` and `character`; every fixed list; the limits of `level` (0 to 9), `qty` (from 1), `count` (from 2), modifiers (-5 to 10) and `proficiency` (2 to 6); `long` not larger than `normal`; bad dice such as `d8`, `1d7`, `0d6` and `1d4 + 0`; a formula that is empty or contains `STRENGTH` or 1.5; `count` without `countLabel` and the reverse; `formula` on an `auto` roll. Check that a third roll doesn't hide errors inside the rolls, and that a roll of `null` gives an error, not a crash
- [ ] T017 [P] [US2] Write failing tests in `tests/load.test.ts` using `tests/helpers/project.ts`, one for each row of "Checks across files" in `data-model.md`. Also check: a missing deck; invalid JSON in a deck and in a card; a file starting with a byte order mark loads; `Longsword.json` isn't found as `longsword`; a filled deck lacking each value in FR-015, including `FINESSE` needing STR and DEX and `PROF` on a weapon needing `proficientWeapons`; an empty `proficientWeapons` is enough; a filled wizard deck from the product spec is valid; a blank deck needs no character but rejects a modifier of 16; a missing value is reported once, naming each card
- [ ] T018 [US2] In `tests/load.test.ts`, add failing tests for several mistakes at once: two in one card and one in another are all reported; a bad `qty` doesn't hide card errors; a bad `summary` doesn't hide a wrong edition; an unreadable card doesn't stop the others; two runs give identical messages in the same order (depends on T017)
- [ ] T019 [P] [US2] Add failing tests to `tests/cli.test.ts`: a deck with three mistakes exits 1, prints three `Error:` lines with forward slashes and no stack trace, prints nothing to standard output, and creates no file

### Implementation for User Story 2

- [ ] T020 [US2] In `src/schema.ts`, add one function that turns each `zod` issue into a field path such as `rolls[0].formula[1]` and our own wording, with `reportInput` on, following the problem table in the command contract. Give one problem per unknown field. Make the two-roll limit, the `count` pair and `long` larger than `normal` custom checks that always run and cope with values of the wrong type (`research.md`, decisions 2 and 3). Makes T016 pass
- [ ] T021 [US2] In `src/load.ts`, remove a byte order mark before parsing, and add every check in "Checks across files" in `data-model.md`, each running whenever the parts it needs are valid. Order problems by deck first, then cards in deck order. Word them as in the command contract. Makes T017 and T018 pass (depends on T020)
- [ ] T022 [US2] Run T019's tests and fix anything they show in `src/cli.ts` (depends on T021)

**Checkpoint**: every problem in the command contract has a test that passes

---

## Phase 5: User Story 3 - Add a card without touching the code (Priority: P3)

**Goal**: a player can add a weapon or spell with one new file and one deck entry.

**Independent Test**: copy a test card, change its ID, name and values, add it to a deck and check it.

- [ ] T023 [P] [US3] Add tests to `tests/load.test.ts`: a new weapon and a new spell each load after adding one card file and one deck entry; a broken card file the deck doesn't name has no effect; a deck of 100 different cards loads in under 2 seconds. Fix `src/load.ts` if any fails
- [ ] T024 [P] [US3] Update `README.md`: say what the tool does now; how to check a deck, with example output; how to add a card, linking to the files contract; and that printing cards isn't available yet. Add an SRD section with the attribution statement in `research.md`, decision 9, word for word, and no other credit to its publisher

**Checkpoint**: all three stories work

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T025 Compare the fields, limits and defaults in `src/schema.ts` with `docs/product-spec.md` and the files contract, and fix any difference in the same change
- [ ] T026 Run `npm run typecheck`, `npm test` and sections 2 to 5 of `specs/002-card-data-loader/quickstart.md`. Fix any failure, and undo the trial edits to `cards/` and `decks/`
- [ ] T027 Compare all six files in `cards/` with the official SRD 5.2.1 PDF linked in `research.md`, decision 8: every value, and whether each summary is accurate. Fix any mistake in the card file
- [ ] T028 **Project owner**: read the text of the six files in `cards/` and confirm that a new player would understand it. An AI agent must leave this task unchecked

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Setup (T001) → Foundational (T002-T003) → US1 (T004-T015) → US2 (T016-T022) → US3 (T023-T024) → Polish (T025-T028)
```

- **US1** depends only on the foundational phase.
- **US2** adds checks and wording to the loader US1 creates, so it follows US1.
- **US3** needs US1 to load cards. Its tests share `tests/load.test.ts` with US2, so it follows US2.
- **T028** can happen any time after T010 and doesn't block step 3.

### Within Each User Story

- Write tests first and see them fail, then implement.
- Tasks that change the same file run in ID order.
- Type checks and all tests pass before the next story starts.

### Parallel Opportunities

- **US1**: T004 to T007 together, then T009 to T013 together.
- **US2**: T016, T017 and T019 together.
- **US3**: T023 and T024 together.

---

## Parallel Example: User Story 1

```bash
# Separate files with no dependency on each other:
Task: "Weapon cards in cards/weapons/"
Task: "Spell cards in cards/spells/"
Task: "Test deck in decks/test-cards.json"
Task: "Sheet count in src/impose.ts"
Task: "--deck option in src/options.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Finish Setup and Foundational.
2. Finish User Story 1.
3. Stop and check the supplied deck. Wrong data is already refused here, but the messages are basic.

### Incremental Delivery

1. **US1**: six real cards that load.
2. **US2**: clear messages, all in one run, and checks across files.
3. **US3**: adding cards, and the README.
4. **Polish**: full checks and a comparison with the rules.

---

## Notes

- Don't calculate circle values, draw cards or check text overflow in this feature.
- Don't write a PDF from a deck, not even with numbered boxes.
- Step 1's physical print test (T034 in `specs/001-print-layout-calibration/tasks.md`) is still not
  done. This feature doesn't change page geometry, so it adds no new print test.
- Commit after each task or small group.
