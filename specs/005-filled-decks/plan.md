# Implementation Plan: Filled Decks from Character Stats

**Branch**: `claude/quirky-babbage-gwv0zd` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-filled-decks/spec.md`

## Summary

A deck with `"fill": true` prints its character's totals inside the circles. A new pure module works out
each formula's total from the deck's character. The front description gains the number and, for a weapon
the character isn't proficient with, a changed label. The card template writes the number into the
existing circle, and the fit check gains one more measurement: a number must fit inside its circle. The
"can't be filled in yet" warning goes away, and a filled example deck is added.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: unchanged: `playwright` 1.63.0, `zod` 4.6.7, `@fontsource/alegreya-sans` 5.3.1
and `@fontsource/cinzel` 6.0.0

**Storage**: JSON card and deck files, optional picture files, PDF output

**Testing**: Node's built-in test runner, with `pdfjs-dist` reading the PDFs

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: a filled deck of 90 cards in under 30 seconds, the same as a blank one

**Constraints**: no network access, no file saved by a failed run, blank decks, backs and the calibration
deck unchanged, filled circles within 0.1 mm of their blank position

**Scale/Scope**: 1 new module, 7 formula terms, 1 new kind of fit error, 1 new example deck, no change to
the card or deck format

Nothing is left to clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | Placement, mirroring and rotation stay in `src/impose.ts` and `src/pages.ts`, which don't change. The number sits inside the existing circle, inside the 5 mm text margin. |
| II. A Bad Deck Never Prints | Pass | Pass | Missing stats are still errors from the loader. A number too wide for its circle, or a label too wide for its roll, is an error with card, zone and millimetres. Nothing is clipped. |
| III. Readable by a New Player | Pass | Pass | The number is 11 pt, the same as the dice. Every circle still follows its printed `+` or `DC`, also with a negative total. The label still says what the number is made of, and says "not proficient" when `PROF` is left out. The sign is a printed character, not a colour. |
| IV. Cards Hold Rules, Decks Hold Characters | Pass | Pass | Totals are worked out at print time from the deck's character. No card file changes, and the same card prints blank or filled. Proficiency is decided by the deck's `proficientWeapons`. |
| V. Same Input, Same Cards | Pass | Pass | Totals are plain arithmetic on the input, with no randomness. Digits and `−` are in the bundled font, and the existing font check covers them. |
| VI. Prove It With Tests, Then Paper | Pass | Pass | Unit tests cover every term, proficiency, zero and negative totals. PDF tests read the numbers from a filled deck of all six test cards, and compare a blank deck with the step 4 output. Page geometry, mirroring and print settings don't change. The step 1 paper test is still **not done**. |

Workflow gates: rendered filled fronts are looked at before merging (gate 5). The card and deck format
don't change, so gate 6 doesn't apply, but the new example deck is a data file and gets a test. The print
test must be reported as not done (gate 3).

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/005-filled-decks/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions and what the prototype measured
├── data-model.md        # How a total is worked out, and what a filled roll contains
├── quickstart.md        # How to check that it works
├── contracts/
│   ├── filled-circles.md   # What prints in and under a circle, for people writing decks
│   └── cli.md              # Changed and new messages
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── resolve.ts           # New: works out a formula's total for a character. No HTML and no browser
├── front.ts             # Changed: describeFront takes an optional character; rolls gain the number and label
├── templates/
│   ├── card.ts          # Changed: writes the number in the circle, and leaves out "+" before a negative one
│   └── card.css         # Changed: number inside the circle
├── fit.ts               # Changed: numbers that don't fit their circle; fronts described with the character
├── render.ts            # Changed: passes the character on to the fronts and the checks
├── load.ts              # Changed: the "can't be filled in yet" warning is removed
└── cli.ts               # Changed: passes the character of a filled deck to rendering
decks/
└── starter-wizard.json  # New: the filled example deck, all six test cards
tests/
├── resolve.test.ts      # New: every term, proficiency, zero, negative, whole numbers
├── front.test.ts        # Changed: filled rolls and the "not proficient" label
├── pdf-filled.test.ts   # New: numbers and circle positions in real PDFs; blank deck unchanged
├── fit.test.ts          # Changed: a number too wide for its circle
├── load.test.ts         # Changed: no fill warning
├── test-cards.test.ts   # Changed: the example deck loads and fills without errors
└── helpers/             # Changed if needed: reading text inside circles
README.md                # Changed: how to fill a deck in
docs/product-spec.md     # Already changed by the spec: label and zero rules
specs/003-card-front-template/contracts/   # Changed: notes that point here
```

**Structure Decision**: `resolve.ts` is the file the product spec's folder list already names. It holds
only arithmetic, so it can be tested without a browser, as `front.ts` and `back.ts` are. No new folders or
dependencies.

## Design Notes

- **Order of work in a run** doesn't change: check options → load and check the deck → read pictures →
  choose the kind of back → build the pages → check characters and fit → print → save. Totals are worked
  out while building the pages.
- **Which character**: the command passes the deck's character to rendering only when `fill` is true.
  Without it, `describeFront` gives exactly what it gives today, so blank decks can't change.
- **One description per card**: fronts, the character check and the fit check all call `describeFront`
  with the same character, so they can't disagree about what is printed.
- **Missing stats**: the loader already stops a filled deck that lacks a stat. `resolve.ts` treats a
  missing value as a programming error and throws, so a gap in the loader shows up in tests rather than as
  a wrong number.
- **Proficiency**: decided per card, from whether the card is a spell or its ID is in
  `proficientWeapons`. The same rule applies to `PROF` in any roll of a weapon, not only the attack.
- **The number** is stored as the text to print, such as `13` or `−1` with U+2212, so the font check sees
  it like any other text. The `+` or `DC` before the circle never changes, so a filled circle sits
  exactly where the empty one does.
- **Circle fit**: a separate measurement from zone fit, because a circle has a fixed size inside its roll.
  It reports the front rolls zone, the number and the overflow.
- **Order of problems** doesn't change: by card in deck order, then missing characters, then front zones
  with circle problems in the rolls zone, then back zones.
- **For step 6**: the number's look is in `card.css`, beside the circle's.

## Complexity Tracking

No constitution violations to justify.
