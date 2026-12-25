---

description: "Task list for the print layout and calibration deck"
---

# Tasks: Print Layout and Calibration Deck

**Input**: Design documents from `/specs/001-print-layout-calibration/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cli.md, quickstart.md

**Tests**: Included, because the constitution (principle VI) requires automated tests for placement,
page order and validation, and tests that inspect the generated PDFs.

**Organization**: Tasks are grouped by user story so each story can be finished and checked in turn.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to
- Lengths are millimetres. Rows, columns and slots count from 0; sheets and boxes count from 1.

---

## Phase 1: Setup

**Purpose**: a project that installs, type-checks and runs tests

- [X] T001 Create `package.json` (`"type": "module"`, `"private": true`, `engines.node` `>=22.18`) with exact versions: `playwright` 1.63.0 and `@fontsource/alegreya-sans` 5.3.1 as dependencies; `typescript` 7.1.2, `@types/node` 22.20.8 and `pdfjs-dist` 6.5.438 as dev dependencies. Add scripts `cards` (`node src/cli.ts`), `test` (`node --test "tests/**/*.test.ts"`) and `typecheck` (`tsc --noEmit`). Run `npm install` to create `package-lock.json`
- [X] T002 [P] Create `tsconfig.json` with `strict`, `noEmit`, `module` `nodenext`, `target` `es2024`, `erasableSyntaxOnly`, `allowImportingTsExtensions` and `types: ["node"]`, covering `src` and `tests`
- [X] T003 [P] Create `.gitignore` with `node_modules/` and `out/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: placement, PDF reading and safe saving, which every story uses

**⚠️ CRITICAL**: no user story work can begin until this phase is complete

- [X] T004 [P] Write failing tests in `tests/impose.test.ts` for A4 and long-edge flip: margins 10.5 and 16.5; front slot order; back at the same row and column `2 - col` with rotation 0 for all nine slots; sheet counts of 1, 1, 2 and 2 for 1, 9, 10 and 18 boxes; zero boxes throws; the through-paper point `(width - x, y)` of each front box centre equals its back box centre
- [X] T005 [P] Write failing tests in `tests/output.test.ts`: `prints/test.pdf` gives `prints/test-fronts.pdf` and `prints/test-backs.pdf`; missing folders are created; earlier files are replaced; a target that is a folder is an error; when the second or third rename fails, no new or temporary file remains and all earlier files keep their old bytes
- [X] T006 Implement `src/impose.ts`: `PAPERS` with `a4` 210 × 297; card 63 × 88; grid 189 × 264; margins calculated from those; `splitSheets(count)`; `frontPosition(slot, paper)` and `backPosition(slot, paper, flip)` returning `x`, `y` and `rotate`; and `throughPaper(point, paper, flip)`. Support `long` only for now. Makes T004 pass
- [X] T007 Implement `src/output.ts`: `outputPaths(out)` and `saveAll(files, rename = fs.rename)`. Write temporary files beside the targets, move earlier files aside, rename the new ones into place, then delete the old copies. On any failure delete new files, restore earlier ones and throw an error with the path and reason. Makes T005 pass
- [X] T008 Implement `tests/helpers/read-pdf.ts` with `pdfjs-dist/legacy/build/pdf.mjs`: for each page return its size, text items with position and direction in degrees, and stroked line and rectangle positions. Follow save, restore and transform operators, and convert points to millimetres from the top left corner

**Checkpoint**: placement and saving are tested without a browser

---

## Phase 3: User Story 1 - Print a test deck that lines up (Priority: P1) 🎯 MVP

**Goal**: `npm run cards -- --calibrate` makes three A4 PDFs for long-edge flip, ready for two-pass
printing.

**Independent Test**: run the command, check the three files on screen, then print fronts and backs
in two passes and compare all 18 numbers.

### Tests for User Story 1

> Write these first and make sure they fail before implementation.

- [X] T009 [P] [US1] Write tests in `tests/options.test.ts` following `contracts/cli.md`: `--calibrate` alone gives `out/calibration.pdf`; `--out` accepts only a path ending in `.pdf`; errors for no `--calibrate`, `--deck` with or without `--calibrate`, unknown options, stray arguments and repeated options contain the parts the contract lists
- [X] T010 [P] [US1] Write tests in `tests/pdf.test.ts` that render 1, 9, 10 and 18 boxes on A4 and read the PDFs. Check: 2, 2, 4 and 4 combined pages, and 1, 1, 2 and 2 in each split file; page size within 0.2; every outline within 0.1 of its expected position on both sides; odd combined pages are fronts and even pages are backs; box 1's back is top right and upright; one box leaves eight blank slots on each side; each combined page has the same text and lines, in the same positions, as its split-file page
- [X] T011 [P] [US1] In a second group in `tests/pdf-marks.test.ts`, check: 16 cut marks of 3 on each front, starting at the grid edge and running outwards, and none on backs; the "Sheet N front" or "Sheet N back" label is outside the grid and at least 5 from the paper edge; both calibration pages of a sheet have "Top of page", and the arrow points to the page's top edge
- [X] T012 [P] [US1] Write tests in `tests/cli.test.ts` that run `node src/cli.ts` in a temporary folder: success exits 0, saves three files and prints their paths and the 100% scale reminder; a bad option exits 1 with one `Error:` message and no files; an empty `PLAYWRIGHT_BROWSERS_PATH` folder gives the install command and exits 1

### Implementation for User Story 1

- [X] T013 [P] [US1] Implement `src/options.ts` with `parseOptions(args)` using Node's `parseArgs` with tokens, so repeated options can be rejected. Support `--calibrate` and `--out`, recognise `--deck` only to reject it, and throw errors worded to meet `contracts/cli.md`. Makes T009 pass
- [X] T014 [P] [US1] Implement `src/pages.ts`: `drawPage(sheet, side, settings, { calibration })` returns one `<svg>` with a viewBox in millimetres. Draw each box's outline, a line 3 inside the edge, its number, and "front" or "back" under it, all rotated about the box centre; the label at 7 pt or larger above the middle column; and 16 cut marks on fronts only. Take every position from `src/impose.ts`. With `calibration`, add the arrow and "Top of page" in the middle column's top row, clear of the number. Black lines, no fill
- [X] T015 [US1] Implement `src/render.ts`: `renderPdfs(boxCount, settings, { calibration })` draws each page once, then prints fronts, backs and combined from those strings and returns three buffers without writing files. Use an offline browser context, `@page` in millimetres with zero margin, `preferCSSPageSize` and `printBackground`. Embed `alegreya-sans-latin-700-normal.woff2` as a data URI with lining numerals, and throw if it doesn't load. Always close the browser. Makes T010 and T011 pass (depends on T014)
- [X] T016 [US1] In `src/render.ts`, turn a missing-browser error into one naming `npx playwright install chromium`, and return a warning with both versions when the browser isn't 153.0.8010.12. In `tests/pdf.test.ts`, check that this locked version matches `node_modules/playwright-core/browsers.json`
- [X] T017 [US1] Implement `src/cli.ts`: parse options, render 18 boxes with calibration marks, save all three, then print the paths and scale reminder. Send `Warning:` and `Error:` messages to standard error without a stack trace, and exit 1 on any error. Makes T012 pass (depends on T013, T015, T016, T007)

**Checkpoint**: the default calibration deck can be printed and compared. A trial print here is
useful, but the official paper check is T034.

---

## Phase 4: User Story 2 - Correct a printer that prints it wrong (Priority: P2)

**Goal**: short-edge flip, back offsets, reversed backs and drift scales, so the user can find and
fix a fault.

**Independent Test**: change each setting in turn. Backs change as described, and fronts stay the
same.

### Tests for User Story 2

- [X] T018 [P] [US2] Add failing tests to `tests/impose.test.ts` for short-edge flip: row `2 - row`, same column, rotation 180 for all nine slots, and through-paper point `(x, height - y)` matching each back box centre
- [X] T019 [P] [US2] Add failing tests to `tests/options.test.ts`: `--flip` accepts `long` and `short`; `--backs-order` accepts `same` and `reverse`; `--back-dx` and `--back-dy` accept -5, 5, 0.1, `.5` and negatives after a space or `=`; and 5.1, `1,5`, `1e0`, `NaN`, empty and missing values give the contract's errors
- [X] T020 [P] [US2] Add failing tests in `tests/pdf-corrections.test.ts`. Check: with short-edge flip, box 1's back is bottom left and rotated 180°, for both one box and 18; offsets of 1.5 and -0.5 move every back line and label by that amount within 0.05, and move nothing on fronts; `reverse` puts "Sheet 2 back" first and leaves fronts, combined and labels the same; `reverse` changes nothing for one sheet; short flip, offset and `reverse` work together
- [X] T021 [P] [US2] Add failing tests in `tests/pdf-scales.test.ts` for both flip settings. Check: each scale's zero is at the through-paper point of its front hairline; ticks run from -6 to 6 every 0.5; the horizontal scale increases rightwards and the vertical one downwards; the names `--back-dx` and `--back-dy` are printed; and a simulated drift of 1 right and 2 down puts the hairlines at -1 and -2

### Implementation for User Story 2

- [X] T022 [P] [US2] Add short-edge flip to `backPosition` and `throughPaper` in `src/impose.ts`. Makes T018 pass
- [X] T023 [P] [US2] Add `--flip`, `--back-dx`, `--back-dy` and `--backs-order` to `src/options.ts`. Before `parseArgs`, join an offset option to a following value that starts with `-` and a digit or decimal point. Accept only plain decimals from -5 to 5. Makes T019 pass
- [X] T024 [US2] In `src/pages.ts`, move the whole back page, label included, by the offsets. Leave fronts unchanged (depends on T022)
- [X] T025 [US2] In `src/pages.ts`, draw the calibration hairlines on fronts at (0, 28) and (-20, 0) from the page centre, and the scales on backs at their `throughPaper` points. Use the ranges, ticks, directions and labels in `data-model.md`, with text at 7 pt or larger. Scales never rotate with a box. Makes T021 pass (depends on T024)
- [X] T026 [US2] In `src/render.ts`, reverse only the backs list when `backsOrder` is `reverse`. Makes T020 pass (depends on T024)
- [X] T027 [US2] Add a run to `tests/cli.test.ts` with `--flip short --back-dx 1.5 --back-dy -0.5 --backs-order reverse`, and check that the saved PDFs show all four settings (depends on T023, T025, T026)

**Checkpoint**: every fault in the product spec's test result table has a working fix

---

## Phase 5: User Story 3 - Print on US Letter (Priority: P3)

**Goal**: the same deck and corrections on 215.9 × 279.4 mm paper.

**Independent Test**: run with `--paper letter` and check the page size, box size and margins.

### Tests for User Story 3

- [ ] T028 [P] [US3] Add failing tests to `tests/impose.test.ts` (margins 13.45 and 7.7) and `tests/options.test.ts` (`--paper` accepts `a4` and `letter`, defaults to `a4`, and rejects anything else)
- [ ] T029 [P] [US3] Add failing tests in `tests/pdf-letter.test.ts` for both flip settings and for 1, 10 and 18 boxes: page size within 0.2, outlines within 0.1 of their expected positions, the label outside the grid and at least 5 from the paper edge, and cut marks outside the grid

### Implementation for User Story 3

- [ ] T030 [US3] Add `letter` (215.9 × 279.4) to `PAPERS` in `src/impose.ts` and `--paper` to `src/options.ts`. Fix any A4-only value in `src/pages.ts` or `src/render.ts`. Makes T028 and T029 pass

**Checkpoint**: all three stories work together on both paper sizes

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T031 [P] Write `README.md`: what the tool does so far, setup, all options, two-pass printing at 100% scale, reading the drift scales, matching the flip setting for automatic duplex, and the four-row fault table from `docs/product-spec.md`. Say what the arrows look like on a correct print for each flip setting. Leave out card features that don't exist yet
- [ ] T032 Run `npm run typecheck`, `npm test` and every command in sections 1 and 2 of `specs/001-print-layout-calibration/quickstart.md`. Fix any failure in `src/` or `tests/`
- [ ] T033 Turn the calibration PDFs into images for A4 and Letter with both flip settings, and look at every page: nothing overlaps, is cut off or is hard to read, and numbers, arrows and scales face the right way. Fix any problem in `src/pages.ts`
- [ ] T034 **Project owner, on a real printer**: do the paper check in section 3 of `specs/001-print-layout-calibration/quickstart.md`, and record the printer, paper size, settings and results there. Also ask someone new to the tool to find a fault using only the sheets and `README.md`. An AI agent must leave this task unchecked

**Gate**: build step 3 (card design) stays blocked until T034 passes on at least one paper size. A
size that hasn't been printed is reported as not tested on paper.

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Setup (T001-T003) → Foundational (T004-T008) → US1 (T009-T017) → US2 (T018-T027) → US3 (T028-T030) → Polish (T031-T034)
```

- **US1** depends only on the foundational phase.
- **US2** extends the pages and options US1 creates, so it follows US1.
- **US3** needs US1 for A4 pages. Its tests also cover short-edge flip, so it follows US2.
- **T031** can start once all options are settled (after T030). **T034** comes last.

### Within Each User Story

- Write tests first and see them fail, then implement.
- Tasks that change the same file run in ID order.
- Type checks and all tests pass before the next story starts.

### Parallel Opportunities

- **Setup**: T002 and T003 together, alongside T001.
- **Foundational**: T004 and T005 together. After that, T006, T007 and T008 touch different files and
  can also overlap.
- **US1**: tests T009 to T012 together, then T013 and T014 together.
- **US2**: tests T018 to T021 together, then T022 and T023 together.
- **US3**: T028 and T029 together.

---

## Parallel Example: User Story 1

```bash
# Tests, each in its own file:
Task: "Option tests in tests/options.test.ts"
Task: "Page tests in tests/pdf.test.ts"
Task: "Mark and label tests in tests/pdf-marks.test.ts"
Task: "Command tests in tests/cli.test.ts"

# Then two separate modules:
Task: "Option parsing in src/options.ts"
Task: "Page drawing in src/pages.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Finish Setup and Foundational.
2. Finish User Story 1.
3. Stop and check the three PDFs. A trial print on A4 already shows whether sheets line up.

### Incremental Delivery

1. **US1**: a printable A4 test deck.
2. **US2**: fixes for reload direction, sheet order and drift.
3. **US3**: US Letter.
4. **Polish**: README, full checks, then the owner's paper check.

---

## Notes

- Position items only with SVG coordinates or transforms, never CSS `left` or `top`
  (`research.md`, decision 2).
- Tests for part-filled sheets call `renderPdfs` directly. Don't add a box count option.
- Don't build card schemas, a deck loader or card templates in this feature.
- Commit after each task or small group.
