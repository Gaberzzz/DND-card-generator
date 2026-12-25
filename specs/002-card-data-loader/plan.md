# Implementation Plan: Card Data, Loader and Test Cards

**Branch**: `claude/determined-rubin-fuuwwy` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-card-data-loader/spec.md`

## Summary

Add card and deck formats, a loader that checks them, six real cards and one deck. `--deck` checks a
deck, reports every problem it finds, and lists the cards if there are no errors. One module describes
the shape of a card and a deck. A second reads the files and makes the checks that involve more than
one of them. No PDF is made from a deck in this step.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: `zod` 4.6.7 (new, with no dependencies of its own). `playwright` 1.63.0 and
`@fontsource/alegreya-sans` 5.3.1 are unchanged.

**Development Dependencies**: unchanged

**Storage**: JSON files in `cards/` and `decks/`

**Testing**: Node's built-in test runner

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: a deck of 100 different cards checked in under 2 seconds

**Constraints**: no network access, no PDF written by a deck run, same messages in the same order for
the same files

**Scale/Scope**: 2 card types, 5 roll kinds, 6 cards, 1 deck

The new version is exact in `package.json` and locked in `package-lock.json`. Nothing is left to
clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | Placement and mirroring aren't touched. The sheet count comes from `src/impose.ts`, using the same rule as `splitSheets`. |
| II. A Bad Deck Never Prints | Pass | Pass | Everything is checked against the schema, and any error gives exit code 1. Messages name the file and field. Missing art is a warning. Text overflow is step 4, and no card can print before then. |
| III. Readable by a New Player | Not applicable | Not applicable | Nothing visible on a card changes. |
| IV. Cards Hold Rules, Decks Hold Characters | Pass | Pass | Unknown fields are errors, so a card has no place for a character's values. Formulas use named terms. Editions must match. A new card needs only a data file. |
| V. Same Input, Same Cards | Pass | Pass | `zod` is locked, and there is no network access. File names are matched exactly on every system. Missing art is reported. |
| VI. Prove It With Tests, Then Paper | Pass | Pass | Every error has its own test, and the six cards cover all five roll kinds. Page geometry doesn't change, so no new print test is needed. The step 1 paper test is still **not done**. |

Other constraints: the one new dependency is used now. Rules text comes from SRD 5.2.1, and the README
gains the required credit. The schema, data files and tests change together. No circle values are
calculated and no template is started.

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/002-card-data-loader/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions and what the prototype showed
├── data-model.md        # Fields, rules, checks and test card data
├── quickstart.md        # How to check that it works
├── contracts/
│   ├── cli.md           # --deck, messages and exit codes
│   └── files.md         # Card and deck files, for people writing them
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
cards/
├── weapons/             # longsword.json, shortbow.json
└── spells/              # fire-bolt.json, burning-hands.json, cure-wounds.json, magic-missile.json
decks/
└── test-cards.json      # One of each, blank
src/
├── schema.ts            # New: card and deck shapes, their types, and wording of field errors
├── load.ts              # New: reads files, finds cards, makes checks across files
├── impose.ts            # Changed: sheet count as its own function
├── options.ts           # Changed: accepts --deck or --calibrate
└── cli.ts               # Changed: runs a deck check or the calibration deck
tests/
├── schema.test.ts       # New: each field rule, one mistake at a time
├── load.test.ts         # New: finding cards, checks across files, several errors at once
├── test-cards.test.ts   # New: the six cards against the product spec's table
├── options.test.ts      # Changed: --deck cases
├── cli.test.ts          # Changed: whole deck runs
└── helpers/
    └── project.ts       # New: makes a temporary project with valid files to break
README.md                # Changed: checking a deck, adding a card, SRD credit
package.json             # Changed: zod
package-lock.json
```

**Structure Decision**: `schema.ts` keeps the product spec's name. `load.ts` is separate because the
schema works on data already in memory and can be tested without files. `resolve.ts` waits for step 5.

## Design Notes

- **Order of work in a run**: check options → read the deck → find and read its cards → check each
  file's shape → check across files → print warnings, then errors or the card list.
- **Collecting errors**: the loader returns the deck, its cards, warnings and errors. Only `cli.ts`
  prints or sets the exit code.
- **Checks across files run on whatever is usable.** If the deck has a bad `qty`, its cards are still
  read. If a card has a bad `summary`, its edition is still compared. A field already reported as
  wrong isn't also reported as missing.
- **Order of messages**: deck file first, then cards in deck order. Within a file, the order is fixed
  by the schema.
- **`loadDeck` takes the project folder as an argument**, so tests can use a temporary one. The
  command uses the current folder.
- **For step 3**: the loader's result has checked, typed cards in deck order with quantities, ready
  to be drawn.

## Complexity Tracking

No constitution violations to justify.
