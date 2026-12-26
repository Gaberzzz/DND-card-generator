# Command Contract Changes

```bash
npm run cards -- --deck decks/test-cards.json --size mini [options]
npm run cards -- --calibrate --size mini [options]
```

## New option

| Option | Accepts | Default |
| --- | --- | --- |
| `--size` | `standard`, `mini` | `standard` |

- Works with `--deck` and `--calibrate`, and with every other option.
- Values are lower case. Given twice, it is an error, like any option.
- `standard` gives exactly the output from before this feature.

## Output

| Run | Pages in each split file | Pages in the combined file |
| --- | --- | --- |
| `--calibrate --size mini` | 2 | 4 |
| `--deck` with N cards, `--size mini` | `ceil(N / 16)` | `2 × ceil(N / 16)` |

The success message counts sheets for the size used, for example "17 cards on 2 sheets." with
`--size mini`.

## Messages

| Problem | Message contains |
| --- | --- |
| Unsupported `--size` value | `--size`, the value given, and `standard or mini` |

Overflow errors on mini cards give the overflow in millimetres measured on the mini card. All other
messages, exit codes and file names are unchanged.
