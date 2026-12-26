# Command Contract: Filled Decks

This changes parts of the [step 4 contract](../../004-card-back-template/contracts/cli.md). Options, exit
codes, saved files, the success output and `--calibrate` stay the same.

## Removed

This warning no longer exists:

```text
Warning: decks/my-deck.json: fill: circles can't be filled in yet, so they print empty.
```

## Unchanged

A filled deck without the stats its cards need still fails before anything is drawn:

```text
Error: decks/my-deck.json: character.spellAbility: missing. A filled deck needs it for Burning Hands.
```

## New problem line

```text
Error: cards/weapons/longsword.json: front rolls: the number 1234 is 1.2 mm too wide for its circle. Check formula and the deck's character.
```

| Problem | Message contains |
| --- | --- |
| A number too wide for its circle | Error: the card file, `front rolls`, the number, the millimetres too wide, `formula` and the deck's character |
| A label too wide for its roll, such as one ending ", not proficient" | Error, as for any front zone: the card file, `front rolls`, the millimetres, and the fields to shorten |

A circle problem is reported once per card, however many copies are printed, after any other problem in
the same card's front rolls zone. Problem order is otherwise unchanged.
