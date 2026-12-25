---

description: "Task list for the card front template with circles"
---

# Tasks: Card Front Template with Circles

**Input**: Design documents from `/specs/003-card-front-template/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli.md,
contracts/card-front.md, quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for placement, page
order and validation, and SC-003, SC-005 and SC-007 can only be shown by reading the generated PDFs.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- "Front contract" is `contracts/card-front.md` and "command contract" is `contracts/cli.md`, both in
  `specs/003-card-front-template/`.

---

## Phase 1: Setup

- [X] T001 Run `npm ci`, then `npm install --save-exact @fontsource/cinzel@6.0.0` to update `package.json` and `package-lock.json`. Check that `npm run typecheck` and `npm test` pass. Save a copy of the three PDFs from `npm run cards -- --calibrate` outside the repository, to compare with in T031

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: let one page drawing hold either numbered boxes or cards

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [X] T002 Change `drawPage` in `src/pages.ts` to take a function that draws one position from its number and side, and export the existing numbered box as one such function. Page size, positions, rotation, cut marks, labels, offsets, arrows and scales stay where they are. Change `src/render.ts` to pass that function in and to accept extra CSS and fonts for a deck. All existing tests, including `tests/pdf*.test.ts`, must pass without editing their expected results
- [X] T003 [P] Extend `tests/helpers/read-pdf.ts` to return `circles` (centre and outer width, including the outline) and `fills` (bounds and colour) for each page, instead of throwing on curves. `lines` and `texts` must stay the same, so the calibration tests pass unchanged

**Checkpoint**: the calibration deck works exactly as before, and tests can see circles

---

## Phase 3: User Story 1 - Print fronts a new player can use (Priority: P1) 🎯 MVP

**Goal**: `npm run cards -- --deck decks/test-cards.json` saves three PDFs with six readable fronts and
placeholder backs.

**Independent Test**: run that command, and compare each front with its card file and the front contract.

### Tests for User Story 1

> Write these first and make sure they fail before implementation.

- [X] T004 [P] [US1] Write `tests/front.test.ts` for the wording of a front, without a browser: every row of the roll, formula, text zone and footer tables in the front contract; `count` with `countLabel`; a negative whole number first and later in a formula; no rolls; "Bonus action", "Reaction" and a casting time such as "1 minute"; "Cantrip," and "Level 1," on their own line; concentration, ritual and both. Check all six test cards in full
- [X] T005 [P] [US1] Write `tests/helpers/check-card.ts` with the zones, type sizes and circle size from the front contract written out again as numbers, so that a mistake in the CSS can't hide. It checks one card at a given corner of a page: each expected text is inside its zone, at its size; no text is less than 5 mm from the card edge; every circle is 9 mm across within 0.1 mm, unfilled, with a `+` or `DC` just before it and a label below; the border is 3 mm of `#3A2A1C`
- [X] T006 [US1] Write `tests/pdf-cards.test.ts` using T003 and T005: the six cards in deck order; name, rolls, text and footer at the same positions on a weapon and a spell; the second roll starting at 31.5 mm; a one-roll card; a card with no rolls; both badges; "Protection from Evil and Good" with "bonus action"; "3 rays, 2d6 each" beside an attack roll; text containing `<b>` and `&` printed as written; a line break kept. For 1, 9, 10 and 18 cards, 2, 2, 4 and 4 combined pages and 1, 1, 2 and 2 in each split file. For both papers and both flips, every placeholder back shows its front's name in the mirrored position and rotation. Cut marks and sheet labels are there, and arrows and scales aren't (depends on T003, T005)
- [X] T007 [P] [US1] Change `tests/options.test.ts`: with `--deck decks/a.json`, `out` defaults to `out/a.pdf`; a deck file without an extension works; `--out` still wins; the `--calibrate` default is unchanged
- [X] T008 [P] [US1] Change `tests/load.test.ts`: `fill: true` with a full character gives one warning with field `fill`, and missing character values are still errors; 900 cards are accepted and 901 are an error naming the deck, the number and the limit; a quantity of 1000000000 returns at once; the two art warnings say the front shows "Weapon" or "Spell" instead, and don't mention an icon. Make the same wording change in `tests/test-cards.test.ts`, and expect Burning Hands' new summary, "Everyone in the cone saves."
- [X] T009 [P] [US1] Change `tests/cli.test.ts`: the supplied deck exits 0, saves the three files named in the command contract, and prints everything in its success output, in that order; copies print next to each other in deck order; `--paper letter --flip short --back-dx 1 --backs-order reverse --out x.pdf` all reach the files; a deck with a data error saves nothing, keeps earlier PDFs byte for byte and prints nothing to standard output; a missing browser names the install command. Replace the tests that expect a deck run to write nothing

### Implementation for User Story 1

- [X] T010 [P] [US1] Change `summary` in `cards/spells/burning-hands.json` to "Everyone in the cone saves."
- [X] T011 [P] [US1] Implement `src/front.ts`: turn a `Card` into the `Front` and roll display fields in `data-model.md`, using the wording in the front contract. No HTML. Makes T004 pass
- [X] T012 [P] [US1] Write `src/templates/card.css` at 10 units per millimetre: the zones and type sizes in the front contract, Cinzel bold for names, Alegreya Sans for the rest, dark text on white, 9 mm circles including the outline, and roll columns that start at 5 and 31.5 mm. No `overflow: hidden`, and `white-space` that keeps line breaks
- [X] T013 [US1] Implement `src/templates/card.ts`: the front and the placeholder back ("Back not ready yet" and the card's name) as a border plus a scaled `foreignObject` (`research.md`, decision 1). Escape every value from a card file. Mark each piece of text as a cell with its zone name, for US2 (depends on T011, T012)
- [X] T014 [US1] Add a function to `src/render.ts` that expands quantities in deck order and prints a deck's three PDFs from one set of page strings. Embed Alegreya Sans 400 and 700 and Cinzel 700, and stop with an error if any of them doesn't load. Makes T006 pass (depends on T002, T013)
- [X] T015 [P] [US1] Change `src/options.ts` so a deck's default `out` is `out/<deck file name without extension>.pdf`. Makes T007 pass
- [X] T016 [P] [US1] Change `src/load.ts`: the `fill` warning, the 900-card limit counted from the quantities without building a list, and the new art wording. Makes T008 pass
- [X] T017 [US1] Change `src/cli.ts` to make and save a deck's PDFs with `saveAll`, and print the success output in the command contract. Print warnings first, then errors, and save nothing if there is an error. Makes T009 pass (depends on T014 to T016)
- [X] T018 [US1] Run the supplied deck, make pictures of its front and back pages with `pdftoppm`, and look at both. Fix anything cramped or misaligned in `src/templates/card.css`

**Checkpoint**: the six test cards print. Don't merge yet: text that doesn't fit isn't caught until US2,
and the constitution doesn't allow such a PDF

---

## Phase 4: User Story 2 - Catch text that doesn't fit (Priority: P2)

**Goal**: text that leaves its zone, or needs another font, stops the run with a message that says where.

**Independent Test**: lengthen the text in one zone at a time, and check that each run fails, names the
card and zone, and saves nothing.

### Tests for User Story 2

- [X] T019 [P] [US2] Write `tests/fit.test.ts`: text too long in each of `title bar`, `type line`, `rolls`, `text` and `footer`, one at a time, gives one error with the card file, that zone, a measurement to one decimal place, the direction, and the field to shorten; a 40-letter word is an error; a long name or roll that would run into the text beside it is an error; two cards with mistakes give errors in deck order, and zones from top to bottom; five copies of a card give one error; text that just fits passes. Check one overflow against a separate calculation, such as one extra line of a known height. A character such as `漢` or `ł` in the name, the text or a `countLabel` is an error with the card file and the character, while `é`, `−`, `½` and `’` pass
- [X] T020 [P] [US2] Add tests to `tests/cli.test.ts`: a deck with a fit error exits 1, prints only warnings and errors in the form in the command contract, and leaves earlier PDFs byte for byte

### Implementation for User Story 2

- [X] T021 [US2] Implement the fit check in `src/fit.ts`: a typed, self-contained function for `page.evaluate` that compares each cell's lines and height with its cell and zone, ignores differences under 0.05 mm, and returns millimetres. Turn the results into `Problem` values worded as in the command contract, for the first copy of each card
- [X] T022 [US2] Add the character check to `src/fit.ts`: draw each different character once in its card font, and use `CSS.getPlatformFontsForNode` to find any that isn't from an embedded font (`research.md`, decision 5). Skip spaces and line breaks, and treat a letter and its combining accent as one character (depends on T021)
- [X] T023 [US2] Run both checks in `src/render.ts` after the fonts load and before any PDF is made, and return every error together. Print them from `src/cli.ts`. Makes T019 and T020 pass (depends on T022)

**Checkpoint**: no PDF can have cut-off, overlapping or substituted text. US1 and US2 can be merged

---

## Phase 5: User Story 3 - Show card art (Priority: P3)

**Goal**: a card's picture fills the art zone, and problems with it are warnings.

**Independent Test**: give one card a large picture, one a small picture and one no picture, then compare
the fronts and warnings.

### Tests for User Story 3

- [ ] T024 [P] [US3] Write `tests/helpers/picture.ts`, which makes plain PNG, JPEG and WebP pictures of a given size with the installed browser
- [ ] T025 [US3] Write `tests/art.test.ts`: each format is printed at 53 × 24 mm in the art zone, with a picture of another shape cropped evenly and not stretched; 626 × 284 px gives no warning; 625 × 284 and 626 × 283 px are used, with a warning giving the size and 626 × 284 px; a text file named `.png`, a cut-off PNG, a GIF and an SVG give a "can't be read" warning and the card type in words; "none given" and "not found" still work; the type isn't shown when a picture is; badges stay readable over a picture; warnings are in deck order, and the run succeeds. Extend `tests/helpers/read-pdf.ts` to return picture positions (depends on T024)

### Implementation for User Story 3

- [ ] T026 [P] [US3] Implement `src/art.ts`: read a picture file from the project folder and recognise PNG, JPEG and WebP from its first bytes. Anything else is unreadable. Don't trust the file extension
- [ ] T027 [US3] Show the picture in `src/templates/card.ts` and `src/templates/card.css` with `object-fit: cover`, and badges on a white background. In `src/fit.ts`, wait for each picture to decode, read its size, and replace a picture that fails with the card type in words before the fit check. Return the warnings through `src/render.ts`, in deck order with the loader's. Makes T025 pass (depends on T026)

**Checkpoint**: all three stories work

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T028 [P] Update `README.md` (FR-030): how to print a deck and where the files go, what each circle and label means, how to add art, what to do when text doesn't fit, and that Chromium is now needed for decks. Say that backs are placeholders and that the print test comes first. Remove "It can't print cards yet"
- [ ] T029 [P] Add a test to `tests/pdf-cards.test.ts` that a deck of 90 cards takes under 30 seconds (SC-008), and that two runs of one deck give the same text, circles and positions (FR-029)
- [ ] T030 Run every check in `specs/003-card-front-template/quickstart.md` except section 7. Undo the trial edits to `cards/`, `decks/` and `assets/`
- [ ] T031 Compare the calibration PDFs with the copies from T001, as pictures made with `pdftoppm`. They must be identical. Look again at the final fronts and backs, in colour and in greyscale, and check each front against its file in `cards/`
- [ ] T032 Run `npm run typecheck` and `npm test`, then review the change against each principle in `.specify/memory/constitution.md`. Report the physical print test as not done
- [ ] T033 **Project owner**: show fronts from `out/test-cards.pdf` to someone new to the game and check SC-002: they can say what to roll and what goes in each circle within 10 seconds. An AI agent must leave this task unchecked

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Setup (T001) → Foundational (T002-T003) → US1 (T004-T018) → US2 (T019-T023) → US3 (T024-T027) → Polish (T028-T033)
```

- **US1** depends only on the foundational phase.
- **US2** checks the cells that US1 draws, so it follows US1. US1 isn't merged without it.
- **US3** needs US1's template. It follows US2 because both change `src/fit.ts` and `src/render.ts`.
- **T033** can happen any time after T018 and doesn't block step 4.

### Within Each User Story

- Write tests first and see them fail, then implement.
- Tasks that change the same file run in ID order.
- Type checks and all tests pass before the next story starts.

### Parallel Opportunities

- **Foundational**: T002 and T003 together.
- **US1**: T004, T005, T007, T008 and T009 together, then T010, T011, T012, T015 and T016 together.
- **US2**: T019 and T020 together.
- **US3**: T024 and T026 together.
- **Polish**: T028 and T029 together.

---

## Parallel Example: User Story 1

```bash
# Separate files with no dependency on each other:
Task: "Front wording in src/front.ts"
Task: "Zones and type sizes in src/templates/card.css"
Task: "Default output path in src/options.ts"
Task: "Fill warning, card limit and art wording in src/load.ts"
```

---

## Implementation Strategy

### MVP First

1. Finish Setup, Foundational and User Story 1.
2. Stop and look at the six fronts. This is the best time to change the layout.
3. Finish User Story 2 before merging, so that no PDF can have text that doesn't fit.

### Incremental Delivery

1. **US1**: six readable fronts with circles.
2. **US2**: text that doesn't fit is caught.
3. **US3**: pictures.
4. **Polish**: README, speed, and a check that calibration hasn't changed.

---

## Notes

- Don't draw real backs, fill in circles, or add icons, parchment or title bar colours in this feature.
- Step 1's physical print test (T034 in `specs/001-print-layout-calibration/tasks.md`) is still not done.
  Page geometry doesn't change here, so there is no new print test, but no real cards are printed for use
  until that one passes.
- Commit after each task or small group.
