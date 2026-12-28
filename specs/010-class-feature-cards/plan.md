# Implementation Plan: Class Feature Cards

**Branch**: `claude/tender-faraday-46rn04` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-class-feature-cards/spec.md`

## Summary

A fifth card type, `class-feature`, is added beside `weapon`, `spell`, `magic-item` and `feat`, with its files
in `cards/class-features/`. It goes through the same loading, drawing, fit checks and printing, and reuses the
feat's rules for activation, named rolls, fixed numbers and "No roll of its own". Two things are new: a deck's
character gains `classLevels`, and formulas gain the term `LEVEL`, the character's level in the card's own
class, allowed only on class features. A `scaling` field prints after "By level:" on the front and under "By
level" on the back. One icon, one title bar colour, six cards and one deck are added.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: unchanged: `playwright` 1.63.0, `zod` 4.6.7, `@fontsource/alegreya-sans` 5.3.1
and `@fontsource/cinzel` 6.0.0

**Storage**: JSON card and deck files, optional pictures, SVG icons, PDF output

**Testing**: Node's built-in test runner, with `pdfjs-dist` reading the PDFs. The type check and all 296
existing tests passed on 2026-12-28, before this plan.

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: a deck of 90 cards in under 30 seconds, as before

**Constraints**: no network access; decks without class features print exactly as before; existing decks stay
valid with no `classLevels`; no zone, type size or page geometry changes

**Scale/Scope**: 1 card type, 1 formula term, 1 character field, 1 icon, 1 colour, 6 cards, 1 deck

Nothing is left to clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | `src/impose.ts` and `src/pages.ts` don't change. A class feature is drawn inside the same card box, in both sizes. |
| II. A Bad Deck Never Prints | Pass | Pass | The new type has a strict schema. Subclass and activation must be stated. `LEVEL` on another card type, a level outside 1 to 20, levels adding up to more than 20 and a missing class level in a filled deck are errors that name the file and field. Overflow stays an error, and missing art stays a warning. |
| III. Readable by a New Player | Pass | Pass | Every shared kind of information keeps its zone. A `LEVEL` circle follows `+` and is labelled with the class, such as "FIGHTER LEVEL". Class, level and subclass are in words. White on the title bar is 16.6:1. |
| IV. Cards Hold Rules, Decks Hold Characters | Pass | Pass | The class level is in the deck, and the card holds the formula `LEVEL`. Dice that grow, and uses that depend on a modifier, are rules written in words, the same for every character. After this feature, another class feature needs only data. |
| V. Same Input, Same Cards | Pass | Pass | The icon is bundled, and nothing new is fetched or depends on the time. |
| VI. Prove It With Tests, Then Paper | Pass | Pass | Tests cover the schema, loader, formulas, descriptions, icon and PDFs. Second Wind covers `LEVEL` blank and filled, and Sneak Attack and Bardic Inspiration cover `scaling`. Page geometry doesn't change. The paper tests from features 001 and 007 are still **not done**, and SC-006 needs a person. |

- **Scope**: constitution 1.3.0 lists class feature cards and asks for a specification first, which spec 010 is.
- **Simplicity**: no dependency or new module is added. `LEVEL` and `classLevels` serve Second Wind, the only
  supplied card whose circle depends on a level, and the many SRD features like it. `activationTime` and fixed
  numbers aren't used by the six cards, but story 3 needs them, and both come from code shared with feats.
- **Rules text and artwork**: rules are SRD 5.2.1 text or original summaries, and the icon is original.
- **Workflow gates**: the schema, data and tests change together (gate 6). Rendered fronts and backs are
  looked at in colour and greyscale (gate 5). The print test is reported as not done (gate 3).

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/010-class-feature-cards/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions and checked rules values
├── data-model.md        # Fields, rules between fields, and what each part gains
├── quickstart.md        # How to check that it works
├── contracts/
│   ├── files.md         # The class feature file format and classLevels, for people writing cards and decks
│   ├── card.md          # What prints where on the front and back
│   └── messages.md      # New and changed errors and warnings
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
assets/icons/class-feature.svg   # New
cards/class-features/            # New: the six test cards
decks/class-features.json        # New: one of each, blank
src/
├── schema.ts            # Changed: the class-feature type, LEVEL, classLevels and their checks
├── load.ts              # Changed: fifth folder, messages that list five, class levels a filled deck needs
├── resolve.ts           # Changed: LEVEL from the character's level in the card's class
├── front.ts             # Changed: type line, labels for LEVEL, "set by the feature", the By level line
├── back.ts              # Changed: the By level part
├── fit.ts               # Changed: which fields to shorten on a class feature
├── icons.ts             # Changed: one more name
└── templates/
    └── frame.ts         # Changed: one more title bar colour
tests/
├── schema.test.ts, load.test.ts, resolve.test.ts, front.test.ts, back.test.ts   # Changed
├── fit.test.ts, frame.test.ts, icons.test.ts, cli.test.ts                       # Changed
├── class-features.test.ts       # New: the six cards' data against research.md
├── pdf-class-features.test.ts   # New: real PDFs, blank and filled, A4 and Letter, standard and mini
└── helpers/                     # Changed: a class feature builder
README.md                # Changed: the card type, icon, class levels, LEVEL, By level, other cards unchanged, adding one
docs/product-spec.md     # Changed: card type, fields, term, deck character, layout, colour, folders, test cards, errors
specs/002-card-data-loader/contracts/files.md      # Changed: points to the class feature file guide
specs/005-filled-decks/contracts/filled-circles.md # Changed: LEVEL and class features
specs/006-high-fantasy-style/contracts/icons.md    # Changed: the new name
```

`src/templates/card.ts` needs no change: the front's description already carries the words for no rolls, and
the By level line is one more text line.

**Structure Decision**: the single-project layout stays. Each existing module already owns one stage of a
run, so each gains its class feature part, and no new source file is needed.

## Design Notes

- **Shared with feats**: class features use the feat's activation rule ("No action" with `uses`, "Always on"
  without), its roll list with `named`, `bonusOnce`, the fixed number display and "No roll of its own". Where
  code tests `card.type === "feat"` for these, it tests for either type instead. Only the fixed number label
  differs: "set by the feature".
- **`LEVEL`**: the formula term schema is built twice, once with `LEVEL` for class features and once without
  for every other type. The second gives `LEVEL` its own message, "can only be used on a class feature", so the
  mistake isn't reported as an unknown term. `formulaLabel` takes the card, so `LEVEL` prints as the class in
  capitals, then "LEVEL". `resolveFormula` reads `character.classLevels[card.class]`, and the loader's
  `missingFields` adds `classLevels.<class>`, so the existing "missing. A filled deck needs it for …" message
  covers FR-013.
- **`classLevels`**: an optional group in `character` with one optional whole number from 1 to 20 per SRD class.
  Unknown classes are refused as unknown fields, like unknown abilities in `modifiers`. A rule between fields
  refuses a total above 20 even when another level is wrong.
- **Type line and By level**: `typeLine` builds "Level 3 Fighter, Champion". `textLines` adds "By level: …"
  after the save result and before the tip, and `describeBack` adds a "By level" part after the rules.
- **Existing output**: no existing words, colours or positions change. The existing PDF tests and the saved
  positions in `tests/fixtures/step5-positions.json` check it.
- **Order of work**: the schema, loader, colour and icon come first, then cards with no level circle (story 1),
  `LEVEL`, `classLevels` and `scaling` (story 2), and messages and documents (story 3).

## Complexity Tracking

No constitution violations to justify.
