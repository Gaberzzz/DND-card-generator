---

description: "Task list for filled decks from character stats"
---

# Tasks: Filled Decks from Character Stats

**Input**: Design documents from `/specs/005-filled-decks/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/filled-circles.md,
contracts/cli.md, quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for formula results,
placement and validation, and SC-001, SC-002 and SC-005 can only be shown by reading the generated PDFs.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- "Circle contract" is `contracts/filled-circles.md` and "command contract" is `contracts/cli.md`, both in
  `specs/005-filled-decks/`.
- The starter wizard is STR −1, DEX +2, CON +1, INT +3, WIS +1, CHA +0, proficiency 2, `spellAbility`
  `INT`, `proficientWeapons` `["shortbow"]`. Its expected fronts are the table in `research.md` section 7.

---

## Phase 1: Setup

- [X] T001 Run `npm ci`, then check that `npm run typecheck` and `npm test` pass (`package.json` doesn't change). Outside the repository, save copies of the PDFs from `npm run cards -- --calibrate` and `npm run cards -- --deck decks/test-cards.json`, to compare with in T024

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the arithmetic every story uses, and a way to pass the character through

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [X] T002 [P] Write `tests/resolve.test.ts`, without a browser, for the total of one formula (data model, "Total"): each ability adds its modifier; `FINESSE` adds the higher of STR and DEX, including when they are equal and when both are negative; `SPELL` adds the modifier of `spellAbility`; `PROF` adds `proficiency` on any spell and on a weapon whose `id` is in `proficientWeapons`; `PROF` adds 0 on a weapon not in the list, and on any weapon when the list is empty, and then `proficient` is `false`; `proficient` is `true` for a weapon formula without `PROF`; whole numbers, including negative ones, are added; totals of 0 and below 0; `[8, "PROF", "SPELL"]` for the starter wizard is 13. A missing modifier, `proficiency` or `spellAbility` throws
- [X] T003 [P] Create `src/resolve.ts` exporting `resolveFormula(card: Card, formula: Term[], character: Character): { value: number; proficient: boolean }`, using the term table in `data-model.md`. No HTML, no browser, no other module from `src/` except `schema.ts` types. Throw an `Error` naming the missing field if the character lacks a value a term needs, because the loader has already checked for it. Makes T002 pass
- [X] T004 Thread an optional character through without changing any output: add `character?: Character` as a fourth parameter to `renderCards` in `src/render.ts` and pass it to `describeFront` there and to `checkText`, which passes it on to both `describeFront` calls in `src/fit.ts`; give `describeFront` in `src/front.ts` an optional second parameter that it ignores for now; in `src/cli.ts`, pass `deck.fill ? (deck.character ?? {}) : undefined`; add the same optional parameter to `printCards` in `tests/helpers/print-cards.ts` (depends on T003)

**Checkpoint**: type checks and all existing tests pass unchanged

---

## Phase 3: User Story 1 - Print cards with my numbers already in (Priority: P1) 🎯 MVP

**Goal**: `npm run cards -- --deck decks/starter-wizard.json` saves three PDFs whose circles hold the
starter wizard's totals.

**Independent Test**: run that command, and compare each circle with the table in `research.md` section 7.

### Tests for User Story 1

> Write these first and make sure they fail before implementation.

- [X] T005 [P] [US1] Add to `tests/front.test.ts`, without a browser: with no character, every roll of the six test cards is exactly as before and has no `number`; with the starter wizard, the six cards' rolls have the numbers in `research.md` section 7 (`"−1"` uses U+2212), and rolls without a circle (Fire Bolt and Burning Hands damage, Magic Missile) have no `number`; a total of 0 gives `"0"`; a save's number is printed as it is. Labels are not tested here (US2)
- [X] T006 [P] [US1] Change `checkFront` in `tests/helpers/check-card.ts`: add an optional `numbers: string[]` to `ExpectedFront`, one per circle in reading order. Without it, circles must still be empty, as today. With it, each circle holds exactly that text, centred within 0.3 mm, at 11 pt; the text before every circle still ends in `+` or `DC`, also when the number starts with `−` (FR-005, constitution III). Leave the number text out of the `rolls` reading so existing expectations still work
- [X] T007 [P] [US1] Write `tests/pdf-filled.test.ts` using T006: print the six test cards with the starter wizard and check every front against `research.md` section 7; print them again with no character and check every circle is empty (SC-002). The exact match with the step 4 output is T024 (FR-013); every filled circle, Longsword's negative ones included, is within 0.1 mm of the same circle in the blank print (SC-005); a deck of 3 copies of Shortbow prints `+ 4` on every copy (FR-002); backs are the same in the blank and filled prints (FR-012); one filled run with `paper: "letter"` and `flip: "short"` puts every number in the right front
- [X] T008 [P] [US1] Add to `tests/test-cards.test.ts` (or a new `tests/starter-wizard.test.ts`): `decks/starter-wizard.json` loads with no errors, has `"fill": true`, names the six test cards in the same order as `decks/test-cards.json`, has the starter wizard character, and gives no warning about `fill`
- [X] T009 [P] [US1] Change `tests/load.test.ts`: the product spec's filled wizard deck test now expects only the art warning, and no warning has the field `fill` (FR-010). Keep every missing-stat test as it is (FR-008)

### Implementation for User Story 1

- [X] T010 [US1] In `src/front.ts`, add `number?: string` to `RollDisplay`. When `describeFront` has a character and a roll has a circle, set `number` from `resolveFormula`: digits for 0 and above, and U+2212 then the digits below 0. Without a character, return exactly what it returns today. Makes T005 pass (depends on T003, T004)
- [X] T011 [US1] In `src/templates/card.ts`, `drawRoll` writes an escaped `number` inside the circle element. The `" +"` before the circle is unchanged, whatever the number. In `src/templates/card.css`, centre the circle's text with 11 pt bold `Card Sans`, the same as `.dice`, without changing the circle's size, border or margin, and with no `overflow: hidden`. Makes T006 and T007 pass with the right numbers (depends on T010)
- [X] T012 [P] [US1] Create `decks/starter-wizard.json`: `"name": "Starter wizard"`, `"edition": "2024"`, `"fill": true`, `"back": "rules"`, the starter wizard character, and the six test cards in the order of `decks/test-cards.json`, each with `qty` 1. Makes T008 pass
- [X] T013 [US1] In `src/load.ts`, remove the warning "circles can't be filled in yet, so they print empty." Makes T009 pass
- [X] T014 [US1] Run `npm run cards -- --deck decks/starter-wizard.json`, make pictures of its pages with `pdftoppm -r 200`, and look at every front. Check numbers are centred and as large as the dice, and that `d20 +` followed by `−1` in the circle is easy to read. Fix spacing in `src/templates/card.css` only

**Checkpoint**: the starter wizard prints with numbers. Don't merge yet: Longsword's label still says
"STR + PROF" for a number that leaves out `PROF`, and a number too wide for its circle isn't caught

---

## Phase 4: User Story 2 - Know what a printed number is made of (Priority: P2)

**Goal**: labels say what each number is made of, including "not proficient".

**Independent Test**: run one deck with a proficient and a non-proficient weapon, and read each label.

### Tests for User Story 2

- [X] T015 [P] [US2] Add to `tests/front.test.ts` every row of the labels table in the circle contract: a spell and a proficient weapon keep their blank-deck label; a non-proficient weapon's `["STR", "PROF"]` gives "STR, not proficient", `["FINESSE", "PROF"]` gives "higher STR/DEX, not proficient", and `["PROF"]` gives "not proficient"; a non-proficient weapon's damage `["STR"]` keeps "STR"; `PROF` in the middle of a formula, such as `["STR", "PROF", 1]`, gives "STR + 1, not proficient"; without a character, labels are as before
- [X] T016 [P] [US2] Extend `tests/pdf-filled.test.ts`: the starter wizard's Longsword attack label reads "STR, not proficient" and Shortbow's "DEX + PROF"; a filled deck with `proficientWeapons: ["shortbow", "longsword"]` prints Longsword as `d20 + 1` with "STR + PROF"; a non-proficient weapon with `["FINESSE", "PROF"]` as its first of two rolls fits with no errors (research section 3)

### Implementation for User Story 2

- [X] T017 [US2] In `src/front.ts`, when `resolveFormula` returns `proficient: false`, build the label from the formula without `PROF` using the existing `formulaLabel`, then add ", not proficient", or use "not proficient" alone if nothing is left. Makes T015 and T016 pass (depends on T010)

**Checkpoint**: every filled label matches the circle contract

---

## Phase 5: User Story 3 - Catch a deck that can't be filled in (Priority: P3)

**Goal**: a filled number that doesn't fit stops the run, with a message that says where.

**Independent Test**: give a card a formula with a large whole number, run a filled deck, and check that it
fails, names the card and number, and saves nothing.

### Tests for User Story 3

- [X] T018 [P] [US3] Add to `tests/fit.test.ts`: a filled weapon with formula `["STR", 9990]` fails with the card's file, field `front rolls`, and a message matching the command contract ("the number … is … mm too wide for its circle. Check formula and the deck's character."), with the overflow to one decimal place; the same card in a blank deck has no error; every total from −5 to 30 fits (SC-006), and so does `−100`; 3 copies give one error; a label "higher STR/DEX + 1, not proficient" as a first roll is a `front rolls` error naming `formula`; a filled card's circle error comes after any other `front rolls` error for that card and before its `front text` errors
- [X] T019 [P] [US3] Add to `tests/cli.test.ts`: a filled deck with a too-wide number exits 1, prints the error line from the command contract, and saves no PDF while keeping earlier files (FR-014); a filled deck missing `spellAbility` still exits 1 with the unchanged missing-stat line; a successful filled run prints no `fill` warning and ends with the same closing line as a blank run

### Implementation for User Story 3

- [X] T020 [US3] In `src/fit.ts`, in `measureOverflow`, for each `.circle` with text in a card side not yet seen, compare the width of its text (a `Range` over its contents) with the circle's inner width (`clientWidth`), in millimetres using the existing scale and tolerance. Report it as a separate overflow kind with the number, under the zone `front rolls`, after that zone's own result. Report each problem once: when the zone result for a card side comes only from a circle's text spilling out of its circle, drop it and keep the circle error. In `findOverflow`, word it as in the command contract. Makes T018 and T019 pass (depends on T011)

**Checkpoint**: no filled deck can print a number that doesn't fit

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T021 [P] Update `README.md`: replace "Circles always print empty for now…" with how to fill a deck in, using the circle contract: the `fill` and `character` fields, what each term adds, that `proficientWeapons` lists weapon IDs and what "not proficient" means, how negative totals print, and that `decks/starter-wizard.json` is an example. Keep the CC-BY-4.0 credit (FR-017)
- [ ] T022 [P] Add a note to `specs/003-card-front-template/contracts/card-front.md` and `specs/003-card-front-template/contracts/cli.md` that `specs/005-filled-decks` replaces empty circles in filled decks and the `fill` warning. Check that `docs/product-spec.md` agrees with the circle contract, and fix the product spec if not
- [ ] T023 [P] Check FR-015: run `npm run cards -- --deck decks/starter-wizard.json` twice and compare the visible pages of both runs with `checkSamePage`, or by comparing `pdftoppm` pictures
- [ ] T024 Compare `npm run cards -- --calibrate` and `npm run cards -- --deck decks/test-cards.json` with the copies saved in T001, page by page with `pdftoppm` pictures. They must look exactly the same (FR-013)
- [ ] T025 Time `npm run cards -- --deck` with a filled copy of the starter wizard deck at `qty` 15 for each card, which is 90 cards: under 30 seconds (SC-007). Delete the copy afterwards
- [ ] T026 Run every step of `specs/005-filled-decks/quickstart.md`, then `npm run typecheck` and `npm test`. Report SC-004 and the step 1 print test as **not done**

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Setup (T001) → Foundational (T002-T004) → US1 (T005-T014) → US2 (T015-T017) → US3 (T018-T020) → Polish (T021-T026)
```

- **US1** depends only on the foundational phase.
- **US2** changes the labels of the rolls US1 fills, so it follows US1.
- **US3** measures the numbers US1 draws, so it follows US1. It doesn't depend on US2, and the two can
  be done in either order.
- **T024 and T025** need all three stories finished.

### Within Each User Story

- Write tests first and see them fail, then implement.
- Tasks that change the same file run in ID order.
- Type checks and all tests pass before the next story starts.

### Parallel Opportunities

- **Foundational**: T002 and T003 together.
- **US1**: T005 to T009 together, and T012 beside T010 and T011.
- **US2**: T015 and T016 together.
- **US3**: T018 and T019 together.
- **Polish**: T021, T022 and T023 together.

---

## Parallel Example: User Story 1

```bash
# Separate files with no dependency on each other:
Task: "Filled rolls in tests/front.test.ts"
Task: "Numbers in circles in tests/helpers/check-card.ts"
Task: "Filled PDFs in tests/pdf-filled.test.ts"
Task: "The example deck in decks/starter-wizard.json"
```

---

## Implementation Strategy

### MVP First

1. Finish Setup, Foundational and User Story 1.
2. Stop and look at the starter wizard's fronts. This is the best time to change how numbers look.
3. Finish User Stories 2 and 3 before merging, so no label is misleading and no number can overflow.

### Incremental Delivery

1. **US1**: numbers in circles.
2. **US2**: labels that explain a non-proficient weapon.
3. **US3**: numbers too wide for a circle are caught.
4. **Polish**: README, notes in older contracts, and checks that blank decks and calibration haven't
   changed.

---

## Notes

- Don't change backs, the card or deck format, or add icons, parchment or title bar colours in this
  feature.
- Step 1's physical print test (T034 in `specs/001-print-layout-calibration/tasks.md`) is still not done.
  Page geometry doesn't change here, so there is no new print test, but no real cards are printed for use
  until that one passes.
- Commit after each task or small group.
