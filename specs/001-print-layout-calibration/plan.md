# Implementation Plan: Print Layout and Calibration Deck

**Branch**: `claude/loving-cerf-np1ynd` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-print-layout-calibration/spec.md`

## Summary

Build the page layout, mirroring, three PDFs and calibration deck, with numbered boxes in place of
cards. One module works out every position in millimetres. A second turns each page into inline SVG
inside an HTML document, and Playwright's Chromium prints the pages in three different orders. All
three PDFs are made in memory and checked before any file is written.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: `playwright` 1.63.0, `@fontsource/alegreya-sans` 5.3.1

**Development Dependencies**: `typescript` 7.1.2, `@types/node` 22.20.8, `pdfjs-dist` 6.5.438 (reads
the PDFs in tests)

**Storage**: PDF files on local disk

**Testing**: Node's built-in test runner

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: none beyond normal command-line use; the deck is only two sheets

**Constraints**: positions within 0.1 mm, page size within 0.2 mm, no network access during a run,
all three PDFs or none

**Scale/Scope**: 2 paper sizes, 2 flip settings, 18 boxes in the calibration deck, 1 to 18 in tests

All versions are exact in `package.json` and locked in `package-lock.json`. Nothing is left to
clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | `src/impose.ts` holds all placement and mirroring, and all three files use it. Positions are in millimetres. Fronts and backs are separate files, and every page has a label. Boxes mark the 3 mm drift allowance; the shared border colour applies once real cards exist. |
| II. A Bad Deck Never Prints | Pass | Pass | Options are checked before Chromium starts. PDFs are made in memory and saved as a set. Any error gives exit code 1. There is no card data or text zone to check yet. |
| III. Readable by a New Player | Pass | Pass | Labels and scale numbers are at least 7 pt. Everything is black on white. The circle and template rules have nothing to apply to yet. |
| IV. Cards Hold Rules, Decks Hold Characters | Not applicable | Not applicable | No cards or decks in this feature. |
| V. Same Input, Same Cards | Pass | Pass | Versions and font are local and locked, and the browser runs offline. A font that fails to load is an error. A different Chromium version gives a warning. |
| VI. Prove It With Tests, Then Paper | Pass | Pass, paper test pending | Tests read positions, sizes, order and rotation from the PDFs. The two-sheet paper test is a separate task for the project owner and is **not done**. |

Other constraints: two runtime dependencies, both needed now. No schema, card template or `--deck`
loader is built early. The stack is HTML and CSS printed by Chromium, with SVG for the shapes.

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/001-print-layout-calibration/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions and measurements
├── data-model.md        # Values, rules and position formulas
├── quickstart.md        # How to check that it works, on screen and on paper
├── contracts/
│   └── cli.md           # Options, output files, messages and exit codes
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
package.json             # "cards", "test" and "typecheck" scripts; Node version
package-lock.json
tsconfig.json
.gitignore               # node_modules/ and out/
README.md                # Setup, two-pass printing and fault table
src/
├── cli.ts               # Entry point: runs the steps, prints messages, sets the exit code
├── options.ts           # Reads and checks options
├── impose.ts            # Page sizes, sheets, front and back positions, through-paper points
├── pages.ts             # One page as SVG: boxes, cut marks, label, calibration marks
├── render.ts            # Loads the font and prints the three PDFs with Chromium
└── output.ts            # Output names and all-or-nothing saving
tests/
├── impose.test.ts       # Positions, mirroring and sheet counts
├── options.test.ts      # Accepted and rejected options
├── output.test.ts       # Names, replacement and failed saves
├── pdf.test.ts          # Page count, size, order and positions in real PDFs
├── pdf-marks.test.ts    # Cut marks, labels and arrows
├── pdf-corrections.test.ts  # Short-edge flip, offsets and backs order
├── pdf-scales.test.ts   # Drift scales
├── pdf-letter.test.ts   # US Letter
├── cli.test.ts          # Whole command: files, messages and exit codes
└── helpers/
    └── read-pdf.ts      # Gets text and line positions from a PDF in millimetres
```

**Structure Decision**: a single project using the product spec's folders. `impose.ts`, `render.ts`
and `cli.ts` keep the names given there. `pages.ts` draws the numbered boxes, so step 3 can replace
the box drawing without touching placement. Options and saving have their own files so they can be
tested without starting a browser.

## Design Notes

- **Order of work in a run**: check options, lay out sheets, print three PDFs in memory, save all
  three.
- **Page order**: each page is drawn once as a string. Fronts, backs and combined are three lists of
  those same strings, so matching pages can't differ. Reversing changes only the backs list.
- **Back offset**: one shift applied to everything on a back page.
- **Placement**: everything goes through SVG coordinates or transforms. CSS `left` and `top` are not
  used, because Chromium rounds them to whole pixels ([research.md](./research.md), decision 2).
  Step 3 must keep to this when real cards replace the boxes.
- **Tests for part-filled sheets**: the rendering function takes a box count. The command always
  passes 18 and has no option for it.

## Paper Gate

Automated tests can't show how a real printer behaves. After implementation, the project owner
prints the deck using [quickstart.md](./quickstart.md). Card design (build step 3)
can start before that print passes, but no real cards are printed for use until it does
(constitution 1.1.0).

## Complexity Tracking

No constitution violations to justify.
