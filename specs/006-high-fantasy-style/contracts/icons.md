# Icon Contract

For anyone who redraws an icon. The tool reads these files every run and stops if one breaks a rule.

## Files

`assets/icons/<name>.svg`, one per name:

| Group | Names |
| --- | --- |
| Card type | `weapon`, `magic-item`, `feat`, `class-feature` |
| School | `abjuration`, `conjuration`, `divination`, `enchantment`, `evocation`, `illusion`, `necromancy`, `transmutation` |
| Action | `action`, `bonus`, `reaction`, `trigger`, `passive` |
| Badge | `concentration`, `ritual`, `attunement` |

## Rules

- One `<svg>` element with `viewBox="0 0 24 24"`.
- Only shapes inside it: `path`, `circle`, `ellipse`, `rect`, `polygon`, `polyline`, `line` and `g`.
- Every fill and stroke is `currentColor` or `none`. The tool decides the colour.
- No `text`, `image`, `use`, links, `style`, `script`, scripts in attributes, or anything from another
  file.
- Original drawings only, as the constitution requires for frame art. Record the author in the commit.
- Each icon must look different from the others in its group at 2.6 mm, in black and white.

A file that breaks a rule stops every run with one message, before any deck is read:

```text
Error: assets/icons/evocation.svg: the view box must be "0 0 24 24". Fix the icon, then try again.
```

## Icon key

The README shows this key with each icon, so a new player can learn them:

| Icon | Means | Where it shows |
| --- | --- | --- |
| `weapon` | A weapon | Type line, and the art zone of a weapon with no picture |
| `magic-item` | A magic item | Type line, and the art zone of a magic item with no picture |
| `feat` | A feat | Type line, and the art zone of a feat with no picture |
| `class-feature` | A class feature | Type line, and the art zone of a class feature with no picture |
| School icons | That school of magic | Type line, and the art zone of a spell with no picture |
| `action` | Takes your action | Ability banner |
| `bonus` | Takes your bonus action | Ability banner |
| `reaction` | Takes your reaction | Ability banner |
| `trigger` | Use it when something happens | Ability banner |
| `passive` | Works by itself | Ability banner |
| `concentration` | Needs concentration | Badge in the art zone |
| `ritual` | Can be cast as a ritual | Badge in the art zone |
| `attunement` | Needs attunement before it works | Badge in the art zone |
