# Implementation Plan: Ability Banner

**Branch**: `claude/optimistic-euler-i5zhit` | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/011-ability-banner/spec.md`

## Summary

Every card front gains a 5 mm banner under the art. It shows whether the card is active, triggered or passive, its
action and when it applies. The art zone shrinks from 27 to 22 mm to make room, and the action leaves the type line.
Cards gain two fields: `abilityKind`, needed only when no action or longer time decides the kind, and `condition`.
The banner is one more HTML zone, so the existing overflow, font and size handling covers it. 46 supplied cards are
updated, and two icons are added.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: unchanged: `playwright` 1.63.0, `zod` 4.6.7, `@fontsource/alegreya-sans` 5.3.1 and
`@fontsource/cinzel` 6.0.0

**Storage**: JSON card and deck files, optional pictures, SVG icons, PDF output

**Testing**: Node's built-in test runner, with `pdfjs-dist` reading the PDFs. The type check and all 325 existing tests
passed on 2027-01-01, before this plan.

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: a deck of 90 cards in under 30 seconds, as before

**Constraints**: no network access; nothing below the banner moves; no back changes; no picture file changes; no page
geometry changes

**Scale/Scope**: 2 card fields, 1 zone, 2 icons, 46 of 350 card files, 5 card types

Nothing is left to clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | `src/impose.ts` and `src/pages.ts` don't change. The banner is inside the card, 5 mm from its sides, and scales with mini cards. |
| II. A Bad Deck Never Prints | Pass | Pass | A missing or contradictory kind, a missing condition and a banner that is too wide are errors that name the file and field, or the zone and millimetres. Low-resolution art stays a warning. |
| III. Readable by a New Player | Pass | Pass | The action is in one place on all five card types. Banner text is 7 pt and can't shrink. Kinds differ by fill, icon and word, so they work in black and white. White on `#2B2118` is 15.7:1. |
| IV. Cards Hold Rules, Decks Hold Characters | Pass | Pass | Kind and condition are rules, the same for every character. A new card needs only data. |
| V. Same Input, Same Cards | Pass | Pass | Both icons are bundled, and nothing new is fetched. |
| VI. Prove It With Tests, Then Paper | Pass | Pass | Tests cover the schema, the words, the fills, the fit and all 46 cards' data. Page geometry doesn't change. The paper tests from features 001 and 007 are still **not done**, and SC-006 needs a person. |

- **Simplicity**: no dependency or module is added. `abilityKind` is asked for only where it can't be worked out.
- **Rules text and artwork**: conditions and summaries are short original wording, and both icons are original.
- **Workflow gates**: the schema, data and tests change together (gate 6). Rendered fronts are looked at in colour and
  greyscale (gate 5). The print test is reported as not done (gate 3).

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/011-ability-banner/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions, measurements, checked rules and the new summaries
├── data-model.md        # Fields, rules between fields, and what the front gains
├── quickstart.md        # How to check that it works
├── contracts/
│   ├── files.md         # The two fields, for people writing cards
│   ├── banner.md        # What prints where, and the icons
│   └── messages.md      # New and changed errors and warnings
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
assets/icons/trigger.svg, passive.svg   # New
cards/                   # Changed: 22 class features, 10 feats, 5 magic items, 9 spells
src/
├── schema.ts            # Changed: abilityKind, condition and their rules
├── front.ts             # Changed: the banner replaces the action
├── fit.ts               # Changed: which fields to shorten in the banner and type line
├── render.ts            # Changed: smallest art size
├── icons.ts             # Changed: two more names
└── templates/
    ├── card.ts          # Changed: draws the banner, and no action on the type line
    ├── card.css         # Changed: the banner zone, and a shorter art zone
    └── frame.ts         # Changed: the art outline's height
scripts/fetch-srd.ts     # Changed: a comment that gives the old art size
tests/
├── helpers/check-card.ts            # Changed: the art and banner zones, and no action on the type line
├── ability-banner.test.ts           # New: the 46 cards against the spec, and that no others have the fields
├── pdf-ability-banner.test.ts       # New: fills, edges and icons of each kind in a real PDF, standard and mini
├── schema.test.ts, front.test.ts, fit.test.ts, art.test.ts, icons.test.ts   # Changed
├── pdf-style.test.ts                # Changed: art height, where the action icon is, and the action's step 5 position
└── other PDF and card data tests    # Changed: expected banner words, and new summaries
README.md                # Changed: kinds, banner, icons, fields and art size
docs/product-spec.md     # Changed: zones, card drawings, fields, art size and errors; "Planned next" goes
specs/002, 003, 006, 008, 009 and 010, contracts/    # Changed: point to this feature's contracts
```

**Structure Decision**: the single-project layout stays. Each module already owns one stage of a run, so each gains
its banner part.

## Design Notes

- **Schema**: `condition` joins `everyCard`. `abilityKind` joins the shared `activation` fields of magic items, feats and
  class features, so they have one rule. The rules between fields use `when: () => true` and `complete`, like
  `TIME_FITS`. The reaction rule applies to all five types.
- **Banner words**: `action()` in `front.ts` becomes a function that returns the kind, words, condition and icon. The
  `uses` test behind "No action" goes.
- **Drawing**: the banner zone holds two cells in a row. The first can't shrink. The second takes the rest of the width
  and doesn't wrap, so a condition that is too long is measured as too wide. With an edge, the padding shrinks by its
  width, so text starts in the same place on every kind.
- **Type line**: with the action gone, it has the full 53 mm, so nothing that fits today can stop fitting.
- **Saved positions**: `tests/fixtures/step5-positions.json` doesn't change. Its test skips the action, as it already skips
  other text that later features moved, and the new PDF test covers where the action is now.
- **Order of work**: the schema and card data must land together, because 36 supplied cards fail the new rules until
  they are updated. First the fields, data and icons, then the zones and drawing (story 1), conditions and summaries
  (story 2), then messages and documents (story 3). Conditions have to be in the data from the start, because triggered
  cards need them. Story 2 adds the optional ones and the summaries.
- **Test time**: the full run takes about two minutes, mostly in PDF tests. [quickstart.md](./quickstart.md) splits it
  into parts to run side by side. The new PDF test puts one card of each kind on a single sheet.

## Complexity Tracking

No constitution violations to justify.
