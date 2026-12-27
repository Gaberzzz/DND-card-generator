# Implementation Plan: Magic Item Cards

**Branch**: `claude/stoic-einstein-1carke` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-magic-item-cards/spec.md`

## Summary

A third card type, `magic-item`, is added beside `weapon` and `spell`, with its files in
`cards/magic-items/`. It goes through the same loading, drawing, fit checks and printing. A magic weapon
names its base weapon, and the loader attaches that weapon's card, so range, properties, two-handed damage
and mastery are never written twice. A formula made only of whole numbers prints as a number instead of a
circle, on magic items only. Two icons, one title bar colour, six cards and one deck are added.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: unchanged: `playwright` 1.63.0, `zod` 4.6.7, `@fontsource/alegreya-sans` 5.3.1
and `@fontsource/cinzel` 6.0.0

**Storage**: JSON card and deck files, optional pictures, SVG icons, PDF output

**Testing**: Node's built-in test runner, with `pdfjs-dist` reading the PDFs. All 233 existing tests passed
before this plan.

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: a deck of 90 cards in under 30 seconds, as before

**Constraints**: no network access; weapon and spell cards print exactly as before; no zone, type size or
page geometry changes

**Scale/Scope**: 1 card type, 2 icons, 1 colour, 6 cards, 1 deck

Nothing is left to clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | `src/impose.ts` and `src/pages.ts` don't change. A magic item is drawn inside the same card box, in both sizes. |
| II. A Bad Deck Never Prints | Pass | Pass | The new type has a strict schema, and the loader checks the base weapon. Errors name the file and field. Overflow stays an error, and missing art stays a warning. |
| III. Readable by a New Player | Pass | Pass | Every shared kind of information keeps its zone. Circles still follow `+` or `DC` and have a label. Printed numbers have a label too. Rarity and attunement are words. White on the title bar is 14.3:1. |
| IV. Cards Hold Rules, Decks Hold Characters | Pass | Pass | Amounts that depend on a character are formulas. Fixed numbers belong to the item. Base weapon rules stay in the weapon's own card. After this feature, another magic item needs only data. |
| V. Same Input, Same Cards | Pass | Pass | Icons are bundled, and nothing new is fetched or depends on the time. |
| VI. Prove It With Tests, Then Paper | Pass | Pass | Tests cover the schema, loader, formulas, descriptions, icons and PDFs. Page geometry doesn't change. The paper tests from features 001 and 007 are still **not done**, and SC-006 needs a person. |

- **Scope**: the constitution leaves magic items out "until a later specification adds them", which spec 008
  does. The wording can be brought up to date with the project owner's approval; nothing here waits on it.
- **Simplicity**: no dependency or new module is added.
- **Rules text and artwork**: rules are SRD 5.2.1 text or original summaries, and both icons are original.
- **Workflow gates**: the schema, data and tests change together (gate 6). Rendered fronts and backs are
  looked at in colour and greyscale (gate 5). The print test is reported as not done (gate 3).

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/008-magic-item-cards/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions and checked rules values
├── data-model.md        # Fields, rules between fields, and what each function gains
├── quickstart.md        # How to check that it works
├── contracts/
│   ├── files.md         # The magic item file format, for people writing cards
│   ├── card.md          # What prints where on the front and back
│   └── messages.md      # New and changed errors and warnings
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
assets/icons/
├── magic-item.svg       # New
└── attunement.svg       # New
cards/magic-items/       # New: the six test cards
decks/magic-items.json   # New: one of each, blank
src/
├── schema.ts            # Changed: the magic-item type and its rules between fields
├── load.ts              # Changed: third folder, base weapon, messages that list three folders
├── resolve.ts           # Changed: which weapon decides proficiency
├── front.ts             # Changed: magic item words, fixed numbers, art label
├── back.ts              # Changed: attunement, charges and base weapon mastery parts
├── fit.ts               # Changed: which fields to shorten on a magic item
├── icons.ts             # Changed: two more names
└── templates/frame.ts   # Changed: one more title bar colour
tests/
├── schema.test.ts, load.test.ts, resolve.test.ts, front.test.ts, back.test.ts   # Changed
├── fit.test.ts, frame.test.ts, cli.test.ts                                      # Changed
├── magic-items.test.ts      # New: the six cards' data against the spec's table
├── pdf-magic-items.test.ts  # New: real PDFs, blank and filled, A4 and Letter, standard and mini
└── helpers/                 # Changed: a magic item builder and expected fronts
README.md                # Changed: the card type, icons, fixed numbers, adding one
docs/product-spec.md     # Changed: card type, fields, layout, colour, folders, checks, test cards
specs/002-card-data-loader/contracts/files.md     # Changed: points to the magic item file guide
specs/005-filled-decks/contracts/filled-circles.md # Changed: magic items
specs/006-high-fantasy-style/contracts/icons.md   # Changed: the two new names
```

**Structure Decision**: the single-project layout stays. Each existing module already owns one stage of a
run, so each gains its magic item part, and no new source file is needed.

## Design Notes

- **Base weapon**: the loader reads the base weapon's card with the same checks as any other and attaches it
  to the magic item. Later stages never read files. A base weapon that is also in the deck is read once and
  its mistakes are reported once. A base weapon that isn't in the deck gives no art warning.
- **One proficiency rule**: a small helper gives the weapon ID that decides proficiency: a weapon's own ID, a
  magic weapon's base ID, or none. `resolve.ts` and the loader's missing-field check both use it.
- **Fixed numbers**: `describeRoll` prints the total in the dice text and leaves out the circle. The HTML
  template already draws a roll with no circle, so it doesn't change.
- **Existing output**: no existing card has a formula of only whole numbers, and the rule applies only to
  magic items, so weapon and spell output can't change. The existing PDF tests check it.
- **Order of work**: the schema and loader come first, then front and back for items with no base weapon
  (story 1), magic weapons (story 2), spell numbers (story 3), and messages and documents (story 4).

## Complexity Tracking

No constitution violations to justify.
