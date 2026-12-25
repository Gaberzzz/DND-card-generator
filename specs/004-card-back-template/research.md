# Research: Card Back Template

**Date**: 2026-12-25 | **Plan**: [plan.md](./plan.md)

Measurements come from a throwaway prototype that used this project's page drawing, fonts and card CSS. It
ran in the cloud container, whose Chromium isn't the locked version, so times and sizes are approximate.

## 1. Space for rules

- **Decision**: one 64 mm rules zone where the parts follow each other, with 1.5 mm between them.
- **Rationale**: short parts leave room for long ones. Heights used by 7 pt text:

  | Card | Height of 64 mm |
  | --- | --- |
  | Test cards, shortest to longest | 12.9 to 24.2 mm |
  | Spell with 600 characters of rules, scaling and components | 45.6 mm |
  | The same with 900 characters | 59.8 mm |
  | The same with 1,000 characters | 65.5 mm, too tall |

  All the test cards fit without changes, and SC-006 is met with room to spare.
- **Alternatives considered**: a fixed zone for each part, which wastes space on most cards and gives rules
  less room. Larger text on short cards, which makes a deck uneven.

## 2. Checking both sides

- **Decision**: extend the step 3 checks to backs, and put the side in the zone name.
- **Rationale**: the check already works on any card HTML with zones. It needs to treat a card's front and
  back as separate things to measure.
- **Alternatives considered**: a second check for backs, which would copy the same measuring code.

## 3. Drawing a shared picture

- **Decision**: put the picture in the CSS once. Draw it whole, at the size that covers the space, inside a
  57 × 82 mm box that hides the rest. Work out that size from the picture's own size, which the browser
  already reports.
- **Rationale**: every back uses the same picture, so its cost is multiplied by the number of cards. Printing
  one PDF from a 1200 × 1400 px picture:

  | Method | 27 cards | 90 cards | 900 cards |
  | --- | --- | --- | --- |
  | `background-size: cover` | 3.1 s | 10.2 s | not measured |
  | Whole picture behind a clipping box | 0.01 s | not measured | 0.06 s (PNG: 0.24 s) |

  A deck prints backs twice, once alone and once in the combined file, so the first method would take
  about 20 seconds of the 30 allowed for 90 cards. With the second, the PDF holds one copy of the original
  JPEG, and 900 cards made a 0.5 MB file.
- **Alternatives considered**: `object-fit: cover`, which was as slow, and also repeats the picture's data in
  the page for every card. Cropping the picture once on a canvas, which was fast but compresses a JPEG a
  second time. An SVG symbol, which was as slow as the first method.
- **Limit**: art on fronts still uses `object-fit: cover`. Each front usually has a different picture, and
  fronts must not change in this step. A large deck with art on every card could be slow, so this is worth
  measuring when real art is added.

## 4. Smallest picture

- **Decision**: 674 × 969 px.
- **Rationale**: 57 × 82 mm at 300 dpi is 673.2 × 968.5 px, rounded up. As on fronts, comparing both sides
  with these numbers is the same as checking for 300 dpi after cropping.

## 5. When the back picture can't be used

- **Decision**: a warning, then rules backs for the whole deck.
- **Rationale**: this is what the spec asks for. All backs share one picture, so there is never a mix of the
  two kinds in a deck.
- **Alternatives considered**: an error for a left-out `backArt`. Decks with `"back": "art"` are already
  valid, and the constitution makes missing art a warning.
