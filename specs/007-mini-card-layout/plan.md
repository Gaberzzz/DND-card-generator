# Implementation Plan: Mini Cards, Sixteen per Sheet

**Branch**: `claude/optimistic-shannon-rk2i5h` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-mini-card-layout/spec.md`

## Summary

A new `--size` option picks `standard` (the default, unchanged) or `mini`. The card size becomes part of
the page settings, and `src/impose.ts` gains one table of the two layouts: standard is 3 × 3 at scale 1,
mini is 4 × 4 at scale 0.75. Every placement function takes the size, so mirroring stays in one place.
Cards keep being drawn in their own 63 × 88 mm coordinates; `src/pages.ts` adds `scale(0.75)` to each
card's transform, so text, art, circles, frame, border and type sizes all shrink together and nothing in
the card templates changes. The fit check measures in millimetres of the card as printed, so mini
overflow is reported in mini millimetres. The calibration deck makes two full sheets for either size.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: unchanged: `playwright` 1.63.0, `zod` 4.6.7, `@fontsource/alegreya-sans` 5.3.1
and `@fontsource/cinzel` 6.0.0

**Storage**: unchanged: JSON card and deck files, picture files, SVG icons, PDF output

**Testing**: Node's built-in test runner, with `pdfjs-dist` reading the PDFs

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: a deck of 90 cards in under 30 seconds, as before; mini needs fewer pages

**Constraints**: standard output unchanged page for page; no network access; no change to the card or
deck format; placement and mirroring only in `src/impose.ts`

**Scale/Scope**: 1 new option, 2 layouts, about 6 source files changed, no new dependency or file format

Nothing is left to clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.* Checked against constitution
1.2.1, which allows the mini size.

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | Both layouts live in one table in `src/impose.ts`, and every position, mirror and margin comes from it. A mini card is the standard card scaled evenly to 75%: 47.25 × 66 mm, 2.25 mm border in the shared colour, text 3.75 mm from the edge. Page sizes stay exact. Sheet labels and cut marks stay in the margins. Fronts and backs stay separate files. |
| II. A Bad Deck Never Prints | Pass | Pass | Validation, overflow and warnings run the same way for both sizes. An even scale means a card fits as mini exactly when it fits as standard. Overflow is reported in mini millimetres. A bad `--size` stops the run before anything is written. |
| III. Readable by a New Player | Pass | Pass | Zones stay in the same places. Body text is 5.25 pt and labels 4.5 pt on mini cards, the 1.2.0 limits, and text is never shrunk further. Colours and icons scale with the card, so black-and-white prints keep their meaning. |
| IV. Cards Hold Rules, Decks Hold Characters | Pass | Pass | The size is a print setting, not a card or deck field. The same files print in either size without edits. |
| V. Same Input, Same Cards | Pass | Pass | Same deck, options and files give the same pages. No new dependency, font or network use. |
| VI. Prove It With Tests, Then Paper | Pass | Pass | Unit tests cover mini positions, mirroring with 4 rows, margins and sheet counts. PDF tests check mini page and card sizes, order and back positions for both flips and papers, and that standard output is unchanged. The mini two-sheet manual print is **not done**, and must be reported so. |

Workflow gates: rendered mini fronts and backs are looked at before merging (gate 5). The card and deck
format don't change, so gate 6 doesn't apply. The print test must be reported as not done (gate 3).
No dependency is added (Simplicity).

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/007-mini-card-layout/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions: scaling, where size lives, calibration marks, fit units
├── data-model.md        # The layout table, numbers for each paper, settings change
├── quickstart.md        # How to check that it works
├── contracts/
│   └── cli.md           # The new --size option and changed output
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── impose.ts            # Changed: Size type and LAYOUTS table; card, grid, margins, positions,
│                        #   sheet counts and splits all take the size (default standard)
├── pages.ts             # Changed: PageSettings gains size; cards scaled in their transform; cut
│                        #   marks, label, arrow, hairlines and scales use the size's geometry
├── options.ts           # Changed: reads --size standard|mini
├── render.ts            # Changed: default size; splitSheets and the fit check get the size
├── fit.ts               # Changed: measures in millimetres of the printed card's width
└── cli.ts               # Changed: calibration deck is two full sheets; sheet count uses the size
tests/
├── impose.test.ts       # Changed: mini positions, mirroring, margins, sheet counts
├── options.test.ts      # Changed: --size values, default and errors
├── fit.test.ts          # Changed: a mini overflow is reported in mini millimetres
├── pdf-mini.test.ts     # New: mini calibration and card PDFs on A4 and Letter, both flips, offsets
└── helpers/check-page.ts  # Changed: expected boxes and margins for mini
README.md                # Changed: how to print mini cards and test them first
```

**Structure Decision**: no new module. The size is one more print setting, like paper and flip, so it
goes where those already live. The card templates and CSS don't change.

## Design Notes

- **Scaling, not redrawing**: each card is an SVG group placed with `translate(x y)`. For mini, the
  transform becomes `translate(x y) scale(0.75)`, and the 180° turn for short-edge backs stays about the
  standard card's centre inside the scaled group. Everything inside the card, including the
  `foreignObject` that holds the HTML text, scales with it.
- **One layout table**: `LAYOUTS = { standard: { columns: 3, rows: 3, scale: 1 }, mini: { columns: 4,
  rows: 4, scale: 0.75 } }`. Card size, grid size, margins, per-sheet count and back positions are worked
  out from it. Functions take `size` last with a default of `standard`, so existing callers and tests
  keep working unchanged.
- **Calibration marks**: the hairlines and scales sit around the centre of the box in row 1, column 1,
  which on a standard sheet is the page centre, as today. Their offsets from that centre scale with the
  card so they stay inside a mini box; the scale ticks stay in real millimetres. The "Top of page" arrow
  sits in the middle of the top box in column 1 and also shrinks with the card, so on a mini sheet it
  stays clear of the box's own words and of the line between columns.
- **Fit check units**: `measureOverflow` divides by pixels per millimetre of card width. It is given the
  printed card width (47.25 mm for mini), so its messages give mini millimetres.
- **Art thresholds** stay as they are: a picture good for 300 dpi on a standard card is 400 dpi on mini.

## Complexity Tracking

No constitution violations to justify.
