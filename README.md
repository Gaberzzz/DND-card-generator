# D&D Card Generator

A command-line tool that will turn card data into print-ready PDFs of trading-card-size D&D cards.

It can't make cards yet. So far it makes a **calibration deck**: two sheets of numbered boxes that
show whether your printer puts each back behind its own front. The full plan is in
[docs/product-spec.md](docs/product-spec.md).

## Setup

You need [Node.js](https://nodejs.org) 22.18 or later.

```bash
npm ci
npx playwright install chromium
```

## Make the calibration deck

```bash
npm run cards -- --calibrate
```

| File | Pages | Use |
| --- | --- | --- |
| `out/calibration-fronts.pdf` | 2 | Manual printing, first pass |
| `out/calibration-backs.pdf` | 2 | Manual printing, second pass |
| `out/calibration.pdf` | 4 | Automatic double-sided printing, or checking on screen |

| Option | Values | Default |
| --- | --- | --- |
| `--paper` | `a4`, `letter` | `a4` |
| `--flip` | `long`, `short` | `long` |
| `--back-dx` | millimetres from `-5` to `5`; positive moves backs right | `0` |
| `--back-dy` | millimetres from `-5` to `5`; positive moves backs down | `0` |
| `--backs-order` | `same`, `reverse` (affects the backs file only) | `same` |
| `--out` | path for the combined PDF; the other two add `-fronts` and `-backs` | `out/calibration.pdf` |

Right and down are as you see them on the back page. If any option is wrong or a file can't be
saved, no new PDFs are written.

## Print on both sides by hand

Use plain paper until everything lines up.

1. Print the fronts file. Set the scale to 100% or "Actual size", never "Fit to page".
2. Measure a box. It should be 63 × 88 mm. If it isn't, check the scale setting.
3. Let the ink dry, then put the stack back in the tray, turned over so the blank side gets printed.
4. Print the backs file with the same scale and paper settings.
5. Hold each sheet up to the light with the back facing you. Every number should be behind the same
   number, the same way up.

If your printer prints both sides by itself, print `calibration.pdf` instead. Choose the same flip
edge in the print window as you used for `--flip`.

The arrows point to the top of each page. On a correct print, the front and back arrows point to the
same end of the paper with `--flip long`, and to opposite ends with `--flip short`.

## Fix what the test shows

| Test result | Fix |
| --- | --- |
| Back prints on top of the front | Turn the stack over in the tray |
| Back is upside down | Turn the stack 180° in the tray, or use `--flip short` |
| Sheet 2's back is on sheet 1 | Use `--backs-order reverse` |
| Back is shifted by a millimetre or two | Set `--back-dx` and `--back-dy`, as described below |

To measure a shift, look at the box in the middle of either sheet, with the back facing you and light
behind it. A line from the front crosses each scale on the back. Add the number where it crosses to
the option named beside that scale.

For example, if the line crosses the `--back-dx` scale at −1 and the `--back-dy` scale at +0.5, and
you haven't set an offset yet, use:

```bash
npm run cards -- --calibrate --back-dx -1 --back-dy 0.5
```

Print again to check. The shift should now be 1 mm or less, and anything under 3 mm stays inside the
inner line on each box. Pencil the working direction on the tray, and use the same options every
time.

## Development

```bash
npm run typecheck
npm test
```

The project's rules are in [.specify/memory/constitution.md](.specify/memory/constitution.md), and the
design of this feature is in [specs/001-print-layout-calibration](specs/001-print-layout-calibration).
