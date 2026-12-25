# Quickstart: Check the Print Layout

Run these checks after implementation. Options and messages are in [contracts/cli.md](./contracts/cli.md),
and positions are in [data-model.md](./data-model.md).

## Setup

You need Node.js 22.18 or later.

```bash
npm ci
npx playwright install chromium
```

Skip the second command in the Claude Code cloud container, which already has a browser.

## 1. Automated checks

```bash
npm run typecheck
npm test
```

Both must pass. The tests cover 1, 9, 10 and 18 boxes, both paper sizes, both flip settings, offsets,
backs order, page size, box positions and failed saves.

## 2. On-screen checks

| Command | Expect |
| --- | --- |
| `npm run cards -- --calibrate` | Three PDFs in `out/`, with 2, 2 and 4 pages. Box 1's back is top right and upright. |
| `npm run cards -- --calibrate --flip short` | Box 1's back is bottom left and upside down. |
| `npm run cards -- --calibrate --backs-order reverse` | The backs file starts with "Sheet 2 back". The other two files look the same as before. |
| `npm run cards -- --calibrate --back-dx 1.5 --back-dy -0.5` | Backs move right and slightly up. Fronts don't move. |
| `npm run cards -- --calibrate --paper letter` | Pages are 215.9 × 279.4 mm. |
| `npm run cards -- --calibrate --flip sideways` | An error naming `--flip`, `long` and `short`. Exit code 1 and no new PDFs. |

## 3. Paper check

**Status: not done.** Only the project owner can do this, with a real printer. Record the printer,
paper size, settings and results when it is done.

1. Make the calibration deck with default settings, or with `--paper letter` for US Letter.
2. Print the fronts file on plain paper, at 100% scale or "Actual size".
3. Measure one box. It should be 63 × 88 mm, within 0.5 mm.
4. Turn the stack over, reload it, and print the backs file with the same settings.
5. Hold each sheet up to the light with the back facing you. All 18 numbers should match and be the
   same way up.
6. Find where the front's hairline crosses each scale. Add that number to the option named beside
   the scale.
7. If anything is wrong, use the fault table in the README and print again.

**Pass**: every back is behind its own front, drift is under 3 mm, and one offset correction brings
it to 1 mm or less.

Print the other paper size too if you have it. Until then, report that size as not tested on paper.
