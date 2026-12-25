# Command Contract

```bash
npm run cards -- --calibrate [options]
```

## Options

| Option | Accepts | Default |
| --- | --- | --- |
| `--calibrate` | no value | required in this step |
| `--paper` | `a4`, `letter` | `a4` |
| `--flip` | `long`, `short` | `long` |
| `--back-dx` | decimal from -5 to 5; positive moves backs right | `0` |
| `--back-dy` | decimal from -5 to 5; positive moves backs down | `0` |
| `--backs-order` | `same`, `reverse` | `same` |
| `--out` | path ending in `.pdf` | `out/calibration.pdf` |

- Offset directions are as seen on the back page.
- Values can follow a space or `=`, including negative numbers: `--back-dy -0.5` or
  `--back-dy=-0.5`.
- Decimals use a point. `1,5`, `1e0`, empty values and `NaN` are errors.
- Values are lower case. An option given twice is an error.
- Relative paths start from the project folder, because `npm run` always works from there.

## Output files

For `--out prints/test.pdf`:

| File | Pages |
| --- | --- |
| `prints/test-fronts.pdf` | 2 |
| `prints/test-backs.pdf` | 2 |
| `prints/test.pdf` | 4 |

Missing folders are created. Earlier files with these names are replaced only after all three new
PDFs are ready.

## Messages and exit codes

| Exit code | Meaning | Output |
| --- | --- | --- |
| 0 | All three PDFs saved | The three paths, and a reminder to print at 100% scale, on standard output |
| 1 | Nothing new saved | One message starting `Error:` on standard error |

An error about an option names the option and what it accepts. The exact wording may change, but it
must contain these parts:

| Problem | Message contains |
| --- | --- |
| Unsupported value | The option, the value given and the accepted values |
| Offset out of range or not a number | The option, the value given and "-5 to 5" |
| Unknown option or stray argument | The argument and the list of options |
| `--deck` used, alone or with `--calibrate` | `--deck`, that deck files aren't supported yet, and `--calibrate` |
| No `--calibrate` | `--calibrate` |
| `--out` isn't a `.pdf` path | `--out` and ".pdf" |
| Chromium isn't installed | The command that installs it |
| A file can't be saved | The path and the reason |

A Chromium version other than the locked one prints a message starting `Warning:` on standard error,
with both versions. The run continues and can still exit with 0.
