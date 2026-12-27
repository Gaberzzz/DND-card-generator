# Implementation Plan: Feat Cards

**Branch**: `claude/sweet-wozniak-gwrt6z` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/009-feat-cards/spec.md`

## Summary

A fourth card type, `feat`, is added beside `weapon`, `spell` and `magic-item`, with its files in
`cards/feats/`. It goes through the same loading, drawing, fit checks and printing. Feats also get one new roll
kind, `named`, which has its own heading, such as "Initiative". The magic item rules for "Always on" and for
fixed numbers are shared, not copied. One icon, one title bar colour, six cards and one deck are added.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: unchanged: `playwright` 1.63.0, `zod` 4.6.7, `@fontsource/alegreya-sans` 5.3.1
and `@fontsource/cinzel` 6.0.0

**Storage**: JSON card and deck files, optional pictures, SVG icons, PDF output

**Testing**: Node's built-in test runner, with `pdfjs-dist` reading the PDFs. The type check and all 268
existing tests passed before this plan.

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: a deck of 90 cards in under 30 seconds, as before

**Constraints**: no network access; decks without feats print exactly as before; no zone, type size or page
geometry changes

**Scale/Scope**: 1 card type, 1 roll kind, 1 icon, 1 colour, 6 cards, 1 deck

Nothing is left to clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | `src/impose.ts` and `src/pages.ts` don't change. A feat is drawn inside the same card box, in both sizes. |
| II. A Bad Deck Never Prints | Pass | Pass | The new type has a strict schema. Prerequisite and activation must be stated, so neither can be forgotten. Errors name the file and field. Overflow stays an error, and missing art stays a warning. |
| III. Readable by a New Player | Pass | Pass | Every shared kind of information keeps its zone. A named roll's circle follows `+` and has a label. The category is in words. White on the title bar is 15.1:1. |
| IV. Cards Hold Rules, Decks Hold Characters | Pass | Pass | Alert's bonus is a formula. A player's choices, such as Magic Initiate's spells, stay off the card. After this feature, another feat needs only data. |
| V. Same Input, Same Cards | Pass | Pass | The icon is bundled, and nothing new is fetched or depends on the time. |
| VI. Prove It With Tests, Then Paper | Pass | Pass | Tests cover the schema, loader, formulas, descriptions, icon and PDFs. Alert and Boon of Fate cover the new roll kind. Page geometry doesn't change. The paper tests from features 001 and 007 are still **not done**, and SC-006 needs a person. |

- **Scope**: constitution 1.3.0 lists feat cards and asks for a specification first, which spec 009 is.
- **Simplicity**: no dependency or new module is added. The new roll kind serves two of the six test cards.
  No supplied feat uses `activationTime` or a fixed number, but story 3 needs them for people's own feats (FR-005
  and FR-010), and both come from code shared with magic items.
- **Rules text and artwork**: rules are SRD 5.2.1 text or original summaries, and the icon is original.
- **Workflow gates**: the schema, data and tests change together (gate 6). Rendered fronts and backs are
  looked at in colour and greyscale (gate 5). The print test is reported as not done (gate 3).

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/009-feat-cards/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions and checked rules values
├── data-model.md        # Fields, rules between fields, and what each part gains
├── quickstart.md        # How to check that it works
├── contracts/
│   ├── files.md         # The feat file format, for people writing cards
│   ├── card.md          # What prints where on the front and back
│   └── messages.md      # New and changed errors and warnings
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
assets/icons/feat.svg    # New
cards/feats/             # New: the six test cards
decks/feats.json         # New: one of each, blank
src/
├── schema.ts            # Changed: the feat type, the named roll, and rules shared with magic items
├── load.ts              # Changed: fourth folder, messages that list four folders
├── front.ts             # Changed: feat words, named rolls, "set by the feat", words for no rolls
├── back.ts              # Changed: the prerequisite part
├── fit.ts               # Changed: which fields to shorten on a feat
├── icons.ts             # Changed: one more name
└── templates/
    ├── card.ts          # Changed: takes the words for no rolls from the front's description
    └── frame.ts         # Changed: one more title bar colour
tests/
├── schema.test.ts, load.test.ts, resolve.test.ts, front.test.ts, back.test.ts   # Changed
├── fit.test.ts, frame.test.ts, cli.test.ts                                      # Changed
├── feats.test.ts        # New: the six cards' data against research.md
├── pdf-feats.test.ts    # New: real PDFs, blank and filled, A4 and Letter, standard and mini
└── helpers/             # Changed: a feat builder
README.md                # Changed: the card type, icon, named rolls, other cards unchanged, adding one
docs/product-spec.md     # Changed: card type, fields, roll kind, layout, colour, folders, test cards
specs/002-card-data-loader/contracts/files.md      # Changed: points to the feat file guide
specs/005-filled-decks/contracts/filled-circles.md # Changed: feats
specs/006-high-fantasy-style/contracts/icons.md    # Changed: the new name
```

`src/resolve.ts` needs no change: a card with no weapon already always counts `PROF`.

**Structure Decision**: the single-project layout stays. Each existing module already owns one stage of a
run, so each gains its feat part, and no new source file is needed.

## Design Notes

- **Shared rules**: magic items and feats use one definition each for the nullable `actionType`, for
  `activationTime`, and for refusing a bonus written twice. In `front.ts`, the title bar words and the fixed
  number display cover both types. Only the label differs, and "No action" for a feat with `uses`.
- **Named rolls**: feats accept the five existing kinds plus `named`. Other types keep their list, so `named`
  on a weapon is refused with the same message as today. `describeRoll` handles it as damage without a type,
  so the roll template doesn't change.
- **Words for no rolls**: `Front` gains a field holding "No roll needed" or "No roll of its own", so the
  template still knows nothing about card types.
- **Existing output**: no existing words, colours or positions change. The existing PDF tests check it.
- **Order of work**: the schema, loader, colour and icon come first, then cards with no roll (story 1), named
  rolls (story 2), and messages and documents (story 3).

## Complexity Tracking

No constitution violations to justify.
