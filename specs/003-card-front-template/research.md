# Research: Card Front Template with Circles

**Date**: 2026-12-25 | **Plan**: [plan.md](./plan.md)

Measurements come from a throwaway prototype that drew the six test cards and three harder ones, printed
them with Playwright 1.63.0, and read the PDF back. It ran in the cloud container, whose Chromium is
159.0.8154.112 and not the locked version.

## 1. Placing HTML cards

- **Decision**: put each card's HTML in a `foreignObject` inside the existing page SVG. Lay it out at 10
  units per millimetre, and scale it by 0.1. Draw the border as SVG.
- **Rationale**: text baselines and zones landed where they should, such as 15.50 mm for the left edge
  of text on card 1. Circles measured 9.00 mm including their outline, and the border 63.00 × 88.00 mm.
  Text stayed real text in the PDF. Step 1 found that plain CSS sizes are rounded by up to 0.2 mm; the
  larger layout units make that rounding too small to matter.
- **Alternatives considered**: CSS `transform` from the page corner, which step 1 measured as slightly
  wrong in size and which would need a second page layout. Drawing text in SVG, which can't wrap lines.

## 2. Measuring text that doesn't fit

- **Decision**: give each piece of text a cell. In the browser, compare the edges of its lines and its
  height with the cell and zone. Ignore differences under 0.05 mm, which are rounding.
- **Rationale**: a name that needed three lines was measured as 1.9 mm too tall. Measurements were
  identical in screen and print modes, so what is checked is what is printed.
- **Alternatives considered**: `overflow: hidden`, which the constitution forbids, and reading the PDF
  afterwards, which would need a PDF library at run time.

## 3. Long spell names

- **Decision**: put a spell's level and action type on two lines, such as "Level 1," above "bonus
  action". Names can use two lines.
- **Rationale**: official names can't be shortened, so they have to fit. Fifty long names were tested
  beside "bonus action" and beside "10 minutes". On one line, "Protection from Evil and Good" and
  "Conjure Woodland Beings" failed. On two lines, all fifty fit.
- **Alternatives considered**: shrinking the name, which the constitution forbids. Using two lines only
  when needed, which makes cards less alike.

## 4. Card name font

- **Decision**: `@fontsource/cinzel` 6.0.0, bold Latin file only.
- **Rationale**: it is the product spec's font, its licence allows bundling, and bold is easier to read at
  10 pt. Weights 400, 600 and 700 fitted the same names, so weight doesn't affect section 3.
- **Alternatives considered**: waiting for step 6, which could make cards that fit now fail later.

## 5. Characters the fonts don't have

- **Decision**: draw each different character once in its card font, and ask Chromium's developer tools
  protocol which font it really used. Anything other than the embedded font is an error.
- **Rationale**: in the prototype, `é`, `−`, `½` and `’` used the embedded fonts, while `ł` and `漢`
  silently used system fonts. The method reports what the browser did instead of guessing.
- **Limit**: the fonts' Latin files leave out some European letters, such as `ł`. The message names the
  letter. The extended files can be added if a card needs one.
- **Alternatives considered**: `document.fonts.check`, which doesn't look at whether a font has the
  character, and a font-reading library, which is one more dependency.

## 6. Pictures

- **Decision**: recognise PNG, JPEG and WebP from the first bytes, embed the file in the page, and let the
  browser crop it with `object-fit: cover`. The browser also gives its size and says if it can't be read,
  using `createImageBitmap`.
- **Rationale**: all three formats decoded and printed. A broken file gave an error that can become a
  warning. Tests later showed that `image.decode()` accepts a picture that was cut off part way, while
  `createImageBitmap` rejects it. No picture library is needed. Comparing the size with 626 × 284 px is the same as checking for
  300 dpi after cropping.
- **Limit**: a WebP picture is stored without compression loss in the PDF, so the file grows. A 30 KB
  picture added about 490 KB. JPEG stayed the same size.
- **Alternatives considered**: linking to the file, which needs file access rules, and `sharp`, which is a
  large dependency.

## 7. Checking in the browser

- **Decision**: write the checks as typed functions in `src/fit.ts` and pass them to `page.evaluate`.
- **Rationale**: the project's type checker already accepts browser types, so the code is checked like the
  rest. Each function must be self-contained, because only its own text reaches the browser.
- **Alternatives considered**: code in a string, as the one-line font check does. That can't be type
  checked, which matters for longer code.

## 8. Rolls with a count

- **Decision**: print the dice at 11 pt, and the words around them, such as "3 rays," and "each", at 7 pt.
- **Rationale**: "3 rays, 2d6 each" then fits beside an attack roll, which a spell such as Scorching Ray
  needs. All of it at 11 pt is unlikely to fit in half the width.

## 9. Speed

- **Decision**: draw the pages once, check them, then print three times as in step 1.
- **Rationale**: 90 cards took 0.25 seconds to load, measure and print three times, after starting
  the program. The limit is 30 seconds, which leaves room for pictures.

## 10. Very large decks

- **Decision**: stop with an error above 900 cards.
- **Rationale**: step 2 only counted cards, so a mistyped quantity was harmless. Now each copy is drawn,
  and a quantity of 1,000,000,000 would use up the computer's memory.
