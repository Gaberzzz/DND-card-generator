---

description: "Task list for mini cards, sixteen per sheet"
---

# Tasks: Mini Cards, Sixteen per Sheet

**Input**: Design documents from `/specs/007-mini-card-layout/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli.md, quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for placement and
page order, and PDF tests that inspect page count, page size and page order. SC-001 to SC-004 can only
be shown from the generated PDFs.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

**Layout change**: Phases 1 to 6 built a 3 × 4 mini sheet and are kept as written. Phase 7 then changed
it to 4 × 4, sixteen per sheet, at the user's request; where the numbers differ, Phase 7 wins.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- "Data model" is `data-model.md`, "command contract" is `contracts/cli.md`, and "research N" is section N
  of `research.md`, all in `specs/007-mini-card-layout/`.
- Lengths are millimetres from the page's top left corner unless a task says otherwise. A mini card is
  47.25 × 66 mm; its drift line is 2.25 mm inside it (42.75 × 61.5 mm).

---

## Phase 1: Setup

- [X] T001 Run `npm ci`, then check that `npm run typecheck` and `npm test` pass. Outside the repository, save copies of the PDFs from `npm run cards -- --calibrate`, `npm run cards -- --calibrate --paper letter --flip short` and `npm run cards -- --deck decks/test-cards.json`, to compare with in T024

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the layout table and the size setting that every story uses. Standard output must not change.

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [X] T002 In `src/impose.ts`, add `export type Size = "standard" | "mini"` and `export const LAYOUTS: Record<Size, { columns: number; rows: number; scale: number }> = { standard: { columns: 3, rows: 3, scale: 1 }, mini: { columns: 3, rows: 4, scale: 0.75 } }`. Keep `CARD` as the standard 63 × 88 mm card that templates draw in. Add `cardSize(size)` (CARD × scale), `gridSize(size)` (columns × card width by rows × card height) and `perSheet(size)` (columns × rows). Give `margins`, `sheetCount`, `splitSheets`, `frontPosition` and `backPosition` a last parameter `size: Size = "standard"`, and work every number out from `LAYOUTS[size]`: back positions are long edge `{ row, col: columns - 1 - col, rotate: 0 }` and short edge `{ row: rows - 1 - row, col, rotate: 180 }` (data model, Positions). Remove the fixed `COLUMNS`, `ROWS`, `PER_SHEET` and `GRID` constants, or keep `GRID` only as `gridSize("standard")` if other files still need it. `throughPaper` doesn't change
- [X] T003 In `src/pages.ts`, add `size: Size` to `PageSettings`, and in `src/render.ts` add `size: "standard"` to `DEFAULT_SETTINGS`. Every existing caller must type check and every existing test must pass unchanged

**Checkpoint**: `npm run typecheck` and `npm test` pass with no test changed. Output is unchanged.

---

## Phase 3: User Story 1 - Print twelve mini cards per sheet (Priority: P1) 🎯 MVP

**Goal**: with `--size mini`, a deck prints twelve 47.25 × 66 mm cards per sheet in 3 columns and 4 rows,
each the standard card at 75%.

**Independent Test**: make a 13-card deck in mini size on A4; check page counts, page size, card size and
positions, and that a card matches its standard version at 75%.

### Tests for User Story 1

- [X] T004 [P] [US1] Add to `tests/impose.test.ts`: for `size` `"mini"` on A4, `frontPosition(slot, "a4", "mini")` for slots 0–11 is at x = 34.125 + 47.25 × (slot % 3), y = 16.5 + 66 × floor(slot / 3), rotate 0; `margins("a4", "mini")` is side 34.125, top 16.5 and `margins("letter", "mini")` is side 37.075, top 7.7; `sheetCount(n, "mini")` is 1, 1, 2, 2, 75 for n = 1, 12, 13, 24, 900; `splitSheets(13, "mini")` gives sheets of boxes 1–12 and 13
- [X] T005 [P] [US1] Add to `tests/options.test.ts`: `--size` defaults to `standard`; `--size mini` and `--size standard` are read with `--calibrate` and with `--deck`; `--size huge`, `--size Mini` and `--size` with no value are errors whose message contains `--size`, the value given and `standard or mini`; `--size` given twice is an error (command contract)
- [X] T006 [P] [US1] In `tests/helpers/check-page.ts`, give `Expected` an optional `size: "standard" | "mini"` (default standard) and write the mini numbers out again, not imported from `src/impose.ts`: 3 columns × 4 rows, card 47.25 × 66, drift line 42.75 × 61.5 at 2.25 mm in, margins A4 34.125 / 16.5 and Letter 37.075 / 7.7, number centre at card x + 23.625 and y + 33 (within 6), back row `3 - row` with short-edge flip. Give `checkMargins` the same optional size: mini fronts have 18 cut marks, at x = side + 47.25 × i for i = 0–3 above and below the grid, and at y = top + 66 × i for i = 0–4 left and right of it. Standard callers must pass unchanged
- [X] T007 [US1] Create `tests/pdf-mini.test.ts` with `renderCards` and the six test cards from `decks/test-cards.json` loaded with `loadDeck` and repeated to make 13 cards: with `{ size: "mini" }` the fronts and backs files have 2 pages each and the combined file 4; every page is 210 × 297 mm within 0.2; compared with a standard run of the same cards, each card's name text sits at 0.75 × its standard offset from its card's corner (mini corner from `frontPosition(slot, "a4", "mini")`), within 0.3 mm; the name's font size is 0.75 × its standard size within 0.05 pt, and the smallest body text on any mini front is at least 5.25 pt − 0.01 (FR-004, FR-006). Also with no `size`, the combined PDF is the same, page for page using `checkSamePage`, as one made with `{ size: "standard" }` (FR-002)
- [X] T008 [P] [US1] Add to `tests/fit.test.ts`: a card that overflows its front text zone by a measured amount at standard size is reported with the same zone at mini size, with an overflow of 0.75 × the standard amount within 0.1 mm (research 6)

### Implementation for User Story 1

- [X] T009 [US1] In `src/options.ts`, add the `size` option and read it with `readChoice("--size", values.get("size") ?? "standard", ["standard", "mini"])` into the print settings (command contract)
- [X] T010 [US1] In `src/pages.ts`, use `settings.size` for every position: `frontPosition(slot, paper, size)` and `backPosition(slot, paper, flip, size)`. Give each card group the transform `translate(x y) scale(s)` when the layout's scale `s` isn't 1, followed by the existing `rotate(180 31.5 44)` for turned backs, so the turn stays about the standard card's centre inside the scaled group (plan, Design Notes). With scale 1, write exactly the transform used today so standard output doesn't change
- [X] T011 [US1] In `src/pages.ts`, make `drawCutMarks` and the sheet label use `margins(paper, size)`, `gridSize(size)` and `cardSize(size)`, so cut marks fall on every mini column and row line and the label sits above the mini grid
- [X] T012 [US1] In `src/render.ts`, pass `settings.size` to both `splitSheets` calls, and in `src/fit.ts` take the printed card width in the check (for example a `cardWidth` field in `TextCheck`, from `cardSize(size).width`) and pass it to `measureOverflow` in place of `CARD.width`, so overflow is in mini millimetres
- [X] T013 [US1] In `src/cli.ts`, count sheets with `sheetCount(total, settings.size)` so the success message says "13 cards on 2 sheets." for a 13-card mini deck (command contract)

**Checkpoint**: T004–T008 pass, and all earlier tests still pass. `npm run cards -- --deck decks/test-cards.json --size mini` makes mini PDFs.

---

## Phase 4: User Story 2 - Mini backs line up when printed double-sided (Priority: P1)

**Goal**: mini backs land behind their fronts for both flips, on part-filled sheets, with offsets and
reversed order, and the calibration deck works in mini size.

**Independent Test**: make the mini calibration deck with each flip and check every box's back position and
rotation in the PDFs.

### Tests for User Story 2

- [X] T014 [P] [US2] Add to `tests/impose.test.ts`: for mini on A4 and Letter and both flips, the centre of `backPosition(slot, paper, flip, "mini")` (using a 47.25 × 66 card) equals `throughPaper` of the centre of `frontPosition(slot, paper, "mini")` for slots 0–11; long-edge backs keep row and mirror column with rotate 0; short-edge backs use row `3 - row`, keep column and rotate 180; slot 0's back is top right with long edge and bottom left with short edge
- [X] T015 [US2] Add to `tests/pdf-mini.test.ts`: for both flips and box counts 1, 12, 13 and 24 (24 with `{ calibration: true }`), `renderPdfs(count, { size: "mini", flip }, …)` gives `ceil(count / 12)` pages in each split file and twice that in the combined file, and every page passes `checkPage` and `checkMargins` with `size: "mini"` (SC-001, SC-003)
- [X] T016 [US2] Add to `tests/pdf-mini.test.ts`: with `{ size: "mini", backDx: 1.5, backDy: -0.5 }` every outline, number and label on each back page moves by (1.5, −0.5) compared with no offset and fronts are unchanged; with `backsOrder: "reverse"` and 24 boxes only the backs file changes and its first page is sheet 2's back
- [X] T017 [US2] Add to `tests/pdf-mini.test.ts`: on the mini calibration deck, with both flips, each front has one 12 mm horizontal and one 12 mm vertical hairline, both inside the outline of the box in row 1, column 1, and each back's scale zero lies at the point behind its hairline, as `tests/pdf-scales.test.ts` checks for standard sheets; every scale label lies inside one mini outline

### Implementation for User Story 2

- [X] T018 [US2] In `src/pages.ts`, centre `hairlinePoints` on the box in row 1, column 1 (`frontPosition(4, paper, size)` plus half of `cardSize(size)`), with offsets of 28 mm down and 20 mm left multiplied by the layout scale; on standard sheets this is the page centre, as now. Pass `size` through `drawHairlines` and `drawScales`. Keep `SCALE` and the tick steps in real millimetres (research 5). Make `drawArrow` use `margins(paper, size)`
- [X] T019 [US2] In `src/cli.ts`, replace `CALIBRATION_BOXES = 18` with `2 * perSheet(settings.size)`, so the calibration deck is two full sheets in either size (FR-015)

**Checkpoint**: T014–T017 pass; `npm run cards -- --calibrate --size mini --flip short` puts box 1's back bottom left, turned over.

---

## Phase 5: User Story 3 - Mini cards on US Letter (Priority: P2)

**Goal**: the mini layout on Letter keeps card and grid size, with Letter margins.

**Independent Test**: make the mini calibration deck on Letter and check page size, card size, margins, label
and cut marks.

### Tests for User Story 3

- [X] T020 [US3] Add to `tests/pdf-mini.test.ts`: for both flips and box counts 1, 13 and 24, `renderPdfs(count, { size: "mini", paper: "letter", flip }, …)` pages are 215.9 × 279.4 mm within 0.2, and pass `checkPage` and `checkMargins` with `paper: "letter", size: "mini"`, which check 37.075 mm side and 7.7 mm top margins, a label above the grid and 18 cut marks in the margins (FR-009, FR-014)

### Implementation for User Story 3

- [X] T021 [US3] Fix anything T020 finds. Nothing new is expected, because Letter only changes margins, which T002 works out from the page size

**Checkpoint**: all three stories pass their tests.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T022 [P] Add to `tests/cli.test.ts`: `--calibrate --size mini` saves three PDFs with 2, 2 and 4 pages; `--calibrate --size huge` exits 1, prints one `Error:` line containing `--size`, `huge` and `standard or mini`, and saves no PDF
- [X] T023 [P] In `README.md`, describe `--size mini`: the card is the standard card at 75%, 47.25 × 66 mm, twelve to a sheet in 3 columns and 4 rows; and that the mini calibration deck (`--calibrate --size mini`) needs its own two-pass test print before mini cards are printed for use (FR-016). Check that `docs/product-spec.md` matches the final behaviour (FR-017)
- [X] T024 Check that the PDFs saved in T001 are the same, page for page, as new ones made with the same commands, by reading both with `tests/helpers/read-pdf.ts` (SC-004)
- [X] T025 Look at the rendered mini fronts and backs from `npm run cards -- --deck decks/test-cards.json --size mini` on both papers and both flips (constitution gate 5), and run `npm run typecheck` and `npm test` (gate 4)
- [X] T026 Run the steps in `quickstart.md`. Report the mini two-pass print (SC-005) and the readability check (SC-006) as **not done**, because they need a printer and a person. Done 2026-12-26: quickstart steps pass; SC-005 and SC-006 are **not done**

---

## Phase 7: Four columns (change request, 2026-12-26)

**Purpose**: four mini cards are 189 mm wide, the width of the standard grid, so mini sheets hold 4 × 4 =
16 cards with the standard margins (10.5 mm and 16.5 mm on A4, 13.45 mm and 7.7 mm on Letter).

- [X] T027 Change the mini tests to 4 × 4 before the code: `tests/impose.test.ts` (positions at 10.5 + 47.25 × (slot % 4); sheet counts 1, 1, 2, 2, 57 for 1, 16, 17, 32, 900 cards; long-edge backs in column `3 - col`), `tests/helpers/check-page.ts` (a `columns` field; mini margins equal to standard; 20 cut marks on mini fronts), `tests/pdf-mini.test.ts` (17 cards make 2 sheets; back corners compared by mirrored column; 1, 16, 17 and 32 boxes; the hairline box at row 1, column 1) and `tests/cli.test.ts` ("17 cards on 2 sheets.")
- [X] T028 In `src/impose.ts`, set `LAYOUTS.mini` to `{ columns: 4, rows: 4, scale: 0.75 }`
- [X] T029 Add to the mini calibration test in `tests/pdf-mini.test.ts`: "Top of page" sits inside the top box in column 1 on fronts and backs, at least 3 mm from that column's "front" or "back" words. Then, in `src/pages.ts`, centre `drawArrow` on the top box in column 1 and multiply its 8, 14, 5, 4 and 18 mm by the layout scale, so standard sheets don't change
- [X] T030 Update the spec, plan, research, data model, command contract, quickstart, checklist notes, README, product spec, and the constitution (1.2.1, PATCH: the layout in the 1.2.0 entry is corrected and no rule changes)
- [X] T031 Run `npm run typecheck` and `npm test`, compare standard output with the PDFs saved in T001, and look at mini fronts, backs and calibration sheets with both flips. The mini paper print (SC-005, now 32 backs) and readability check (SC-006) are still **not done**

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: after Setup; blocks every story
- **US1 (Phase 3)**: after Foundational
- **US2 (Phase 4)**: after Foundational. T015–T017 use the `checkPage` changes from T006 and the scaled transform from T010, so finish US1 first unless working in parallel on those
- **US3 (Phase 5)**: after T006, T010 and T011
- **Polish (Phase 6)**: after all stories

### Within Each User Story

- Write the story's tests first and see them fail, then implement until they pass
- In `src/pages.ts`, T010 → T011 → T018, because they edit the same file
- In `tests/pdf-mini.test.ts`, T007 → T015 → T016 → T017 → T020, because they edit the same file

### Parallel Opportunities

- T004, T005, T006 and T008 touch different files and can be written together
- T014 can be written alongside US1 work
- T022 and T023 can run together

## Parallel Example: User Story 1

```text
Task: "T004 [P] [US1] mini positions, margins and sheet counts in tests/impose.test.ts"
Task: "T005 [P] [US1] --size values and errors in tests/options.test.ts"
Task: "T006 [P] [US1] mini expectations in tests/helpers/check-page.ts"
Task: "T008 [P] [US1] mini overflow in tests/fit.test.ts"
```

## Implementation Strategy

### MVP First (User Story 1)

1. Phases 1 and 2: the layout table, with standard output unchanged
2. Phase 3: `--size mini` makes mini decks
3. Stop and check: the 13-card test and the unchanged standard output

### Incremental Delivery

1. US1: mini cards on A4 with long-edge flip
2. US2: both flips, offsets, backs order and the mini calibration deck, which is what makes a mini deck
   safe to print
3. US3: Letter
4. Polish: command tests, README, unchanged standard output, visual check, and the paper tests reported as
   not done
