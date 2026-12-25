# Research: Print Layout and Calibration Deck

**Date**: 2026-12-25 | **Plan**: [plan.md](./plan.md)

Measurements come from a throwaway prototype that printed four-page A4 and Letter files with
Playwright 1.63.0 and read the line positions back from the PDFs. It ran in the cloud container,
whose Chromium is 159.0.8154.112.

## 1. Page size

- **Decision**: set the size with CSS `@page` in millimetres, zero margin and `preferCSSPageSize`.
  Accept 0.2 mm of rounding.
- **Rationale**: A4 came out as 209.89 × 297.01 mm and Letter as exactly 215.9 × 279.4 mm. Content
  kept its true scale, and four pages stayed four pages.
- **Alternatives considered**: rewriting the page size afterwards with a PDF library. That adds a
  dependency to fix 0.11 mm, which no printer can show.

## 2. Placing boxes

- **Decision**: draw each page as one inline SVG whose units are millimetres.
- **Rationale**: the 3 × 3 grid was measured three ways, on both paper sizes.

  | Method | Result |
  | --- | --- |
  | CSS `left` and `top` | Edges off by up to 0.2 mm. A 0.1 mm shift made no difference on A4. |
  | CSS `transform` | Positions correct and a 0.1 mm shift worked. Box sizes rounded to 62.97 mm. |
  | SVG | Every edge correct to 0.01 mm, and a 0.1 mm shift worked. |

  Only SVG and transforms can meet the 0.1 mm position limit and the 0.1 mm offset steps.
- **For step 3**: HTML card content can be placed with `transform` from the page corner.
- **Alternatives considered**: the other two rows, and drawing PDFs directly with a PDF library,
  which the constitution's stack rules out.

## 3. Making three PDFs

- **Decision**: print three times from the same page strings, in different orders.
- **Rationale**: matching pages have identical source, and no PDF library is needed at run time.
- **Alternatives considered**: printing once and splitting with `pdf-lib`. It works, but adds a
  dependency to save a moment of printing.

## 4. Running TypeScript

- **Decision**: let Node.js run the `.ts` files directly, and use `tsc --noEmit` for type checks.
  Require Node.js 22.18 or later. Turn on `erasableSyntaxOnly` so only supported syntax is used.
- **Rationale**: a TypeScript file and a test both ran on Node.js 22.24 with no flags and passed the
  type check. No build step or extra runner is needed.
- **Alternatives considered**: `tsx` or a compile step. Both add something to maintain for no gain.

## 5. Tests

- **Decision**: Node's built-in test runner, with `pdfjs-dist` to read the PDFs.
- **Rationale**: `pdfjs-dist` gave page sizes and line positions in the prototype. It also gives the
  position and direction of text, which shows rotation. It is only a development dependency.
- **Alternatives considered**: Vitest, which offers nothing needed here, and comparing screenshots,
  which can't measure 0.1 mm well and break on harmless changes.

## 6. Locking Chromium

- **Decision**: pin Playwright to 1.63.0, which selects Chromium 153.0.8010.12. Print a warning when
  the browser that starts is a different version.
- **Rationale**: the constitution locks Chromium's version. Playwright 1.63.0 matches the browser
  folder already in the cloud container, so tests run there. However, that folder really holds
  Chromium 159.0.8154.112, so pinning the package isn't proof of the version. A warning makes a
  mismatch visible without blocking work in the container.
- **Alternatives considered**: Playwright 1.66.1, the newest, which can't find the container's
  browser. An error instead of a warning would stop every run in the container.

## 7. Font

- **Decision**: embed the bold Latin file of Alegreya Sans from `@fontsource/alegreya-sans`, with
  lining numerals. Stop with an error if it doesn't load.
- **Rationale**: it is the product spec's font for everything except card names, and it embedded
  correctly with the browser offline. Embedding it in the page avoids file access rules.
- **Alternatives considered**: a system font, which differs between computers.

## 8. Negative offsets

- **Decision**: accept both `--back-dy -0.5` and `--back-dy=-0.5`. Run `parseArgs` with
  `strict: false`, and check unknown, repeated and missing values in `src/options.ts`.
- **Rationale**: in strict mode `parseArgs` rejects the first form as ambiguous, yet it is what most
  people will type when copying a negative correction from the sheet. This was planned as a step that
  joined the option and value first; non-strict mode turned out to handle it directly.
- **Alternatives considered**: requiring `=`, which makes the most common correction fail, or adding
  an argument library.

## 9. Saving all three files or none

- **Decision**: finish all three PDFs in memory, write them to temporary files beside their targets,
  move any earlier files aside, then rename the new ones into place. If a step fails, delete the new
  files and put the earlier ones back.
- **Rationale**: a file that is open in a viewer can't be replaced on Windows. This keeps the old
  set complete instead of mixing old and new pages.
- **Limit**: a power cut or forced stop during the renames can still leave temporary files.
- **Alternatives considered**: writing directly to the targets, which can leave a mixed set.

## 10. Reading drift

- **Decision**: put a hairline on the front and a scale on the back at the same physical point, once
  for each direction, near the middle of the sheet. View the back with light behind the sheet; the
  scale value at the hairline is the amount to add to that offset.
- **Rationale**: if the back prints 1 mm too far right, the hairline appears 1 mm left of the
  scale's zero. That reads −1, which is the correction. No sign change or subtraction is needed.
- **Alternatives considered**: two rulers to compare, which makes the user work out the sign.
