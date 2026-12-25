# Implementation Plan: Card Front Template with Circles

**Branch**: `claude/inspiring-noether-jow0nx` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-card-front-template/spec.md`

## Summary

`--deck` now makes the three PDFs. Each card front is HTML and CSS placed inside the existing page
drawing, so step 1's layout and mirroring are reused unchanged. Before printing, the browser measures
every piece of text and looks for missing characters. Any problem stops the run before a file is saved.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: `@fontsource/cinzel` 6.0.0 (new: font files only, OFL-1.1).
`playwright` 1.63.0, `zod` 4.6.7 and `@fontsource/alegreya-sans` 5.3.1 are unchanged.

**Development Dependencies**: unchanged

**Storage**: JSON card and deck files, optional picture files, PDF output

**Testing**: Node's built-in test runner, with `pdfjs-dist` reading the PDFs

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: 90 cards in under 30 seconds. The prototype drew, measured and printed 90 cards
without pictures in under a second.

**Constraints**: no network access, zones within 0.1 mm, no file saved by a failed run

**Scale/Scope**: 1 front template, 6 zones, 5 roll kinds, up to 900 cards in a deck

Nothing is left to clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | `src/impose.ts` and the page drawing still do all placement. Every card has the 3 mm border in one colour, and all text stays 5 mm from the edge. |
| II. A Bad Deck Never Prints | Pass | Pass | Data checks run first, then fit and character checks in the browser, then printing. Overflow is measured, never clipped. Messages give the card, zone and millimetres. Art problems are warnings. |
| III. Readable by a New Player | Pass | Pass | One template fixes every zone, and the second roll always starts in the same place. Every circle follows `+` or `DC` and has a label. Sizes are fixed. Nothing depends on colour. |
| IV. Cards Hold Rules, Decks Hold Characters | Pass | Pass | A front is made from the card file and its picture only. Formulas print as names. New cards need no code. |
| V. Same Input, Same Cards | Pass | Pass | Cinzel is locked and embedded, and the browser stays offline. A character that would use another font is an error. Missing art and unfilled circles are reported. |
| VI. Prove It With Tests, Then Paper | Pass | Pass | Tests read the generated PDFs. The six cards cover all five roll kinds. Page geometry, mirroring and print settings don't change. The step 1 paper test is still **not done**. |

Workflow gates: rendered fronts and backs are looked at before merging (gate 5). The card format doesn't
change (gate 6). The print test must be reported as not done (gate 3).

Other constraints: the one new dependency is used now. No icons, colours, filled circles or real backs
are started. The frame is a plain border.

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/003-card-front-template/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions and what the prototype showed
├── data-model.md        # What a front contains, and how a run moves between states
├── quickstart.md        # How to check that it works
├── contracts/
│   ├── cli.md           # --deck output, messages and exit codes
│   └── card-front.md    # What prints where, for people writing cards
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── front.ts             # New: turns a card into the words in each zone. No HTML and no browser
├── templates/
│   ├── card.ts          # New: HTML for a front and for a placeholder back
│   └── card.css         # New: zones, type sizes and circles
├── art.ts               # New: reads a picture file and recognises PNG, JPEG and WebP
├── fit.ts               # New: overflow, picture and character checks in the browser
├── pages.ts             # Changed: takes a function that draws each box or card
├── render.ts            # Changed: prints calibration boxes or cards, with checks before printing
├── load.ts              # Changed: art wording, fill warning, 900-card limit
├── options.ts           # Changed: default output path for a deck
└── cli.ts               # Changed: makes and saves a deck's PDFs
cards/spells/burning-hands.json   # Changed: shorter summary
tests/
├── front.test.ts        # New: wording of every zone and roll kind
├── pdf-cards.test.ts    # New: positions, sizes, circles and backs in real PDFs
├── fit.test.ts          # New: overflow in each zone, missing characters
├── art.test.ts          # New: large, small, missing and unreadable pictures
├── cli.test.ts, load.test.ts, options.test.ts, test-cards.test.ts   # Changed
└── helpers/
    ├── check-card.ts    # New: expected zones, written out separately from the CSS
    ├── picture.ts       # New: makes small test pictures
    └── read-pdf.ts      # Changed: also reads circles and filled shapes
README.md                # Changed: printing a deck, reading circles, adding art, text that doesn't fit
package.json             # Changed: @fontsource/cinzel
package-lock.json
```

**Structure Decision**: `front.ts` holds the wording so it can be tested without a browser. The product
spec listed `card.html`, but the template needs conditions and lists, so it is a TypeScript function and
no template library is added. The CSS stays a real file. The product spec's folder list is updated.

## Design Notes

- **Order of work in a run**: check options → load and check the deck → read pictures → build the pages →
  load fonts → check characters, pictures and fit → print three PDFs in memory → save all three.
- **One page drawing for both decks**: `drawPage` keeps positions, cut marks and labels. The caller
  supplies what goes in each position: a numbered box, or a card. Calibration output must not change, so
  its existing tests stay as they are.
- **Units**: card HTML is laid out at 10 units per millimetre and scaled down by the page drawing. See
  [research.md](./research.md#1-placing-html-cards) for why.
- **Escaping**: every value from a card file is escaped before it goes into HTML.
- **Line breaks** in card text are kept, because text must print unchanged.
- **Measuring**: each piece of text has its own cell. Two roll columns, or the name and action type, can
  overlap only if one leaves its cell, so one rule covers both overflow and overlap.
- **Problems** use the same type as the loader, so `cli.ts` prints them all the same way. Zones take the
  place of a field name.
- **For step 4**: backs replace the placeholder function and use the same checks.
- **For step 5**: a circle is a part of a roll in `front.ts`, so a number can be added there.
- **For step 6**: the look is in `card.css`. The type sizes and fonts are already final.

## Complexity Tracking

No constitution violations to justify.
