# Command Contract: `--deck`

This adds to the [step 1 contract](../../001-print-layout-calibration/contracts/cli.md) and replaces
its rules about `--deck` and a missing `--calibrate`. `--calibrate` otherwise works as before.

```bash
npm run cards -- --deck decks/test-cards.json
```

## Options

- Exactly one of `--deck <path>` and `--calibrate` is required.
- `--deck` takes a path to a deck file, relative to the project folder.
- Print options can be given with `--deck`. They are checked, but have no effect until step 3.

## Exit codes

| Exit code | Meaning | Standard output | Standard error |
| --- | --- | --- | --- |
| 0 | The deck is valid | Card list | Any warnings |
| 1 | At least one error | Nothing | Any warnings, then all errors |

No deck run creates, changes or deletes a file.

## Success output

The wording may change, but it contains the deck name, each card's name and quantity in deck order,
the number of cards, the number of sheets, and that printing cards isn't available yet:

```text
Test cards is valid.
  1 × Longsword
  1 × Shortbow
  1 × Fire Bolt
  1 × Burning Hands
  1 × Cure Wounds
  1 × Magic Missile
6 cards on 1 sheet. Printing cards isn't available yet, so no PDFs were made.
```

## Problem lines

There is one line per problem:

```text
Error: cards/weapons/longsword.json: rolls[0].formula[1]: "STRENGTH" isn't accepted. Use STR, DEX, ...
Warning: cards/spells/fire-bolt.json: art: none given, so a type icon will be used.
```

- Paths use forward slashes on every system. List places count from 0.
- The field is left out when the problem is the whole file.

| Problem | Message contains |
| --- | --- |
| File missing or unreadable | The path and the reason |
| Not valid JSON | The path and the JSON error |
| Missing field | The field and "missing" |
| Unknown field | The field and that it isn't part of the format |
| Wrong value | The field, the value given, and the accepted values or range |
| Card not found | The deck, the entry, the ID, and both places it looked |
| ID in both folders | The deck, the entry and both files |
| ID or type doesn't match its file | The field, its value and what the file's place requires |
| Card listed twice | The entry, the ID and `qty` |
| Editions differ | The card file and both editions |
| Filled deck lacks a value | The `character` field and each card that needs it |
| No art given | A warning with the card file and "type icon" |
| Art file not found | A warning with the card file, the art path and "type icon" |
| Both or neither of `--deck` and `--calibrate` | Both options |
| `--deck` without a path | `--deck` and what it accepts |
