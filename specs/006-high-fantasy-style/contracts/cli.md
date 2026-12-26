# Command Contract: High Fantasy Style

This changes parts of the [step 5 contract](../../005-filled-decks/contracts/cli.md). Options, exit codes,
saved files, the success output and `--calibrate` stay the same.

## Changed warning

A card with no usable art now says the type icon is used. The three cases still differ as before:

```text
Warning: cards/weapons/longsword.json: art: none given, so the front shows the type icon and "Weapon" instead.
Warning: cards/spells/fire-bolt.json: art: assets/art/fire-bolt.png not found, so the front shows the type icon and "Spell" instead.
```

## New error

A broken or missing icon file stops every run, with or without `--deck`, exit code 1 and no PDF:

```text
Error: assets/icons/<name>.svg: <what is wrong>. Fix the icon, then try again.
```

| Problem | Message contains |
| --- | --- |
| Icon file missing | The path and "not found" |
| Not SVG, or wrong view box | The path and the rule broken |
| Text, picture, link, style, script or a fixed colour | The path and the element or attribute found |

## Unchanged

An icon that makes its zone overflow is reported like any text that doesn't fit, for example:

```text
Error: cards/spells/my-spell.json: front type line: 1.4 mm too wide. Shorten typeLine.
```
