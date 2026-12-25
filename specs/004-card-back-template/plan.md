# Implementation Plan: Card Back Template

**Branch**: `claude/dazzling-noether-s69o5z` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-card-back-template/spec.md`

## Summary

Real backs replace the placeholders. A new function turns a card into the words on its back, and the card
template draws them in three zones. The fit and character checks from step 3 now cover both sides. A deck
can name one picture for all its backs, which is stored once per page document however many cards there are.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: unchanged: `playwright` 1.63.0, `zod` 4.6.7, `@fontsource/alegreya-sans` 5.3.1
and `@fontsource/cinzel` 6.0.0

**Storage**: JSON card and deck files, optional picture files, PDF output

**Testing**: Node's built-in test runner, with `pdfjs-dist` reading the PDFs

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: 90 cards in under 30 seconds, with either kind of back

**Constraints**: no network access, zones within 0.1 mm, no file saved by a failed run, and fronts and the
calibration deck unchanged

**Scale/Scope**: 1 back template, 3 zones, 1 new deck field, up to 900 cards in a deck

Nothing is left to clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | Placement, mirroring and rotation stay in `src/impose.ts` and `src/pages.ts`, which don't change. Both kinds of back have the same 3 mm border as fronts, and text stays 5 mm from the edge. |
| II. A Bad Deck Never Prints | Pass | Pass | Back text goes through the same checks as front text before anything is printed. An unusable back picture is a warning. |
| III. Readable by a New Player | Pass | Pass | Rules are 7 pt and the ID is 6 pt, and neither is shrunk. Headings are bold, not coloured. Components are words. |
| IV. Cards Hold Rules, Decks Hold Characters | Pass | Pass | A back is made from the card file only. `backArt` is a deck setting. New cards need no code. |
| V. Same Input, Same Cards | Pass | Pass | Fonts are already bundled and the browser stays offline. Falling back to rules backs is always reported. |
| VI. Prove It With Tests, Then Paper | Pass | Pass | Tests read backs from generated PDFs in every paper and flip setting. Page geometry, mirroring and print settings don't change. The step 1 paper test is still **not done**. |

Workflow gates: rendered fronts and backs are looked at before merging (gate 5). The deck format changes,
so the schema, tests and file guide change together (gate 6). No existing deck needs editing, because
`backArt` is optional. The print test must be reported as not done (gate 3).

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/004-card-back-template/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions and what the prototype showed
├── data-model.md        # What a back contains, and the new deck field
├── quickstart.md        # How to check that it works
├── contracts/
│   ├── card-back.md     # What prints where, for people writing cards
│   └── cli.md           # Changed messages
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── back.ts              # New: turns a card into the words on its back. No HTML and no browser
├── templates/
│   ├── card.ts          # Changed: rules back and picture back replace the placeholder
│   └── card.css         # Changed: back zones
├── schema.ts            # Changed: backArt
├── load.ts              # Changed: finds the back picture, or warns
├── fit.ts               # Changed: checks both sides, and names the side
├── render.ts            # Changed: picks the kind of back, and reads its picture
└── cli.ts               # Changed: passes the back picture on; new closing message
tests/
├── back.test.ts         # New: wording of every part of a back
├── pdf-backs.test.ts    # New: back zones, sizes, words and pictures in real PDFs
├── pdf-cards.test.ts    # Changed: real backs instead of placeholders
├── fit.test.ts          # Changed: back zones, both sides in one run, side names
├── schema.test.ts, load.test.ts, cli.test.ts   # Changed: backArt and messages
└── helpers/             # Changed: back zones, written out separately from the CSS
README.md                # Changed: what is on a back, picture backs, text that doesn't fit
docs/product-spec.md     # Changed: folder list
specs/002-card-data-loader/contracts/files.md   # Changed: backArt
specs/003-card-front-template/contracts/        # Changed: notes that point here
```

**Structure Decision**: `back.ts` matches `front.ts`, so wording can be tested without a browser. No new
folders or dependencies.

## Design Notes

- **Order of work in a run**: check options → load and check the deck → read pictures, including the back
  picture → choose the kind of back → build the pages → check characters and fit → print → save.
- **Choosing the kind of back** comes before the checks, so rules text is checked exactly when it will be
  printed.
- **Where problems are found**: the loader warns if `backArt` is left out or its file is missing. The
  browser step warns if the picture is unreadable or too small. Neither runs with `"back": "rules"`.
- **Checks on both sides**: a card's front and back are measured separately. Today's check skips a file it
  has already seen, so it must count file and side together. Fronts and backs must both be on the page
  when it runs.
- **Zone names in messages** gain the side, such as `front text` and `back rules`, because both sides have a
  title bar and a footer. Existing tests and the README change to match.
- **Order of problems**: by card in deck order, then missing characters, then front zones, then back zones.
- **Characters** are gathered from both sides, so a character used on both is reported once per card.
- **Back picture**: stored once in the page's CSS and drawn uncropped behind a clipping box. See
  [research.md](./research.md#3-drawing-a-shared-picture).
- **Escaping and line breaks** work as on fronts.
- **For step 6**: the look is in `card.css`, and the frame is shared by fronts and backs.

## Complexity Tracking

No constitution violations to justify.
