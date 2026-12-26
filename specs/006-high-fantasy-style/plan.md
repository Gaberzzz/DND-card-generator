# Implementation Plan: High Fantasy Frame Art, Icons and Colours

**Branch**: `claude/compassionate-fermat-u17dw8` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-high-fantasy-style/spec.md`

## Summary

Fronts and rules backs get the classic high fantasy look: parchment, a gold rule with leaf corners, gold
zone separators and coloured title bars. A new frame module draws all of it in millimetres in the card's
SVG, around the HTML that holds the text, so no zone moves. Fourteen original icons are bundled as SVG
files in `assets/icons/` and drawn inline beside the words they repeat. The front and back descriptions
gain the title bar colour and icon names, and the missing-art fallback shows the type icon. Fit checks
already measure everything inside a zone's cells, so icons are checked with no new kind of error.

## Technical Context

**Language/Version**: TypeScript 7.1.2, run directly by Node.js 22.18 or later (no build step)

**Primary Dependencies**: unchanged: `playwright` 1.63.0, `zod` 4.6.7, `@fontsource/alegreya-sans` 5.3.1
and `@fontsource/cinzel` 6.0.0. Icons and frame art are project files, not a package.

**Storage**: JSON card and deck files, optional picture files, 14 SVG icon files, PDF output

**Testing**: Node's built-in test runner, with `pdfjs-dist` reading the PDFs, including fill colours

**Target Platform**: Windows, macOS and Linux command line

**Project Type**: command-line tool

**Performance Goals**: a deck of 90 cards in under 30 seconds, as before

**Constraints**: no network access, no zone, text or circle moves, picture backs, blank slots and the
calibration deck unchanged, decoration at least 0.5 mm from any printed text, circle or icon

**Scale/Scope**: 14 icons, 9 title bar colours, 1 new frame module, 1 new icon module, no change to the
card or deck format

Nothing is left to clarify; see [research.md](./research.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design | How the design meets it |
| --- | --- | --- | --- |
| I. Print Alignment Comes First | Pass | Pass | Placement, mirroring, rotation and offsets stay in `src/impose.ts` and `src/pages.ts`, which don't change. Decoration is drawn inside each card's own coordinates, so it moves and turns with its card. The 3 mm border stays flat `#3A2A1C`, and nothing but leaves sits in the 3–5 mm band. |
| II. A Bad Deck Never Prints | Pass | Pass | Icons sit inside zone cells, so the existing check reports a zone that overflows because of an icon, with card, zone and millimetres. A missing or broken icon file stops the run before anything is drawn. Missing art stays a warning. |
| III. Readable by a New Player | Pass | Pass | Every word stays; icons only repeat them. White on every title bar colour is 6.2:1 or more, and body text on parchment 13.4:1. Type sizes don't change. Each icon has its own shape, so greyscale prints keep the meaning. Leaves and gold lines give way to text: they live only in gaps and the border band. |
| IV. Cards Hold Rules, Decks Hold Characters | Pass | Pass | Colour and icons come from the card's type, school and action type, which the card file already holds. No new field. A new card of an existing type needs no code change. |
| V. Same Input, Same Cards | Pass | Pass | Icons and frame art are bundled files and code, drawn the same way every run. No network. The type icon replacing missing art is still reported as a warning, which now says so. |
| VI. Prove It With Tests, Then Paper | Pass | Pass | Unit tests cover the colour table, contrast, icon files and description fields. PDF tests read fill colours, decoration positions and their distance from text, and compare text and circle positions with the step 5 output. Page geometry, mirroring and print settings don't change. The step 1 paper test is still **not done**, and SC-004 needs a person. |

Workflow gates: rendered fronts and backs are looked at in colour and in greyscale before merging
(gate 5). The card and deck format don't change, so gate 6 doesn't apply. The print test must be
reported as not done (gate 3). Constraints: the icons and frame art are original (Artwork), and no
dependency is added (Simplicity).

**Gate result**: pass, with no exceptions to record.

## Project Structure

### Documentation (this feature)

```text
specs/006-high-fantasy-style/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions, measurements and where each part is drawn
├── data-model.md        # Colours, icon names, frame geometry, description changes
├── quickstart.md        # How to check that it works
├── contracts/
│   ├── icons.md         # The icon file format and the icon key, for people editing icons
│   └── cli.md           # Changed warning and new error
├── checklists/
│   └── requirements.md
└── tasks.md             # Made later by /speckit-tasks
```

### Source Code (repository root)

```text
assets/
└── icons/               # New: 14 original SVG icons, see contracts/icons.md
src/
├── icons.ts             # New: reads and checks the icon files once, and draws an icon inline
├── templates/
│   ├── frame.ts         # New: parchment, gold rule, leaves, separators, title bar fill, colours
│   ├── card.ts          # Changed: uses frame.ts; icons in the title bar, type line, badges and art zone
│   └── card.css         # Changed: white title bar text, icon sizes, badges, gold art outline removed from CSS
├── front.ts             # Changed: Front gains `look` (title bar colour and icon names)
├── back.ts              # Changed: Back gains `bar`
├── fit.ts               # Changed: the character check skips `look`
├── render.ts            # Changed: page CSS scoped so it doesn't restyle card shapes
└── load.ts              # Changed: the missing-art warning says the type icon is used
tests/
├── icons.test.ts        # New: every icon exists, follows the file rules, and differs from the others
├── frame.test.ts        # New: colour table, contrast, frame geometry inside its bands
├── front.test.ts        # Changed: `look` for each test card
├── back.test.ts         # Changed: `bar`
├── load.test.ts         # Changed: warning wording
├── art.test.ts          # Changed: type icon in the art zone, gold outline over pictures
├── pdf-style.test.ts    # New: colours, decoration positions and clearance in real PDFs; text unchanged
└── helpers/             # Changed if needed: reading filled shapes with curves
README.md                # Changed: icon key, the look, black-and-white printing
```

**Structure Decision**: the icons go in `assets/icons/`, the folder the product spec's folder list
already names, so the project owner can open and edit them as pictures. Frame drawing is its own module
beside the card template, because it is geometry in millimetres and `card.ts` is HTML. No new
dependencies or folders apart from `assets/icons/`.

## Design Notes

- **Two layers around the text**: `frame.ts` draws an under layer (border, parchment, title bar fill,
  gold rule, leaves, separators) before the HTML, and an over layer (the art zone's gold outline) after
  it, so the outline also shows over a picture. Badges sit 1 mm inside the art zone, clear of the
  outline.
- **Order of work in a run** doesn't change. Icons are read when `src/icons.ts` is first imported, so a
  missing or broken icon fails every run straight away, before any deck is read.
- **What the descriptions hold**: `describeFront` adds `look`, with the title bar's colour key and icon
  names; `describeBack` adds `bar`. Colours themselves live only in `frame.ts`. The character check reads
  only printed words, so it skips `look`.
- **Icons in fit checks**: an icon is an inline element inside a cell, and the zone check already
  measures every element box inside a cell. No new check is needed.
- **Global page CSS**: today's page style sets `fill: none` and a black stroke on every `path`, for cut
  marks and calibration shapes. It is narrowed to the page's own marks, so icons and frame paths keep
  their colours. The calibration deck's look must not change, which a test already checks.
- **Picture backs and blank slots** don't use the new frame, so they can't change.
- **Order of problems** doesn't change. A broken icon file is not a deck problem; it is a fault in the
  tool's own files and stops the run with one message.

## Complexity Tracking

No constitution violations to justify.
