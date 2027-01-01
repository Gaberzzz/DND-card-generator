# D&D card generator spec

Last updated: Jan 1, 2027

The generator is a command-line tool that turns JSON card data into print-ready PDFs of TCG-size D&D cards. Cards use the 2024 rules and a classic high fantasy look. Each back is mirrored to line up with its front, and fronts and backs also come as separate files for a printer without automatic duplex.

## Scope

**Version 1 includes**

- Weapon and spell cards, written for new players
- Empty white circles for modifiers, or filled numbers for a specific character
- Nine cards per sheet on A4, with US Letter as an option
- Optional mini cards, the standard card scaled to 75%, sixteen per sheet (`007-mini-card-layout`, allowed by constitution 1.2.1)
- Rules text on the back of each card

**Added after version 1:** magic item cards (`008-magic-item-cards`), feat cards (`009-feat-cards`), class feature cards (`010-class-feature-cards`) and an ability banner that shows when each card can be used (`011-ability-banner`).

**Left for later:** conditions, monsters, a visual card editor and professional print-shop bleed files. The data model leaves room for new card types.

## PDF output

Every run writes three PDFs. A deck of N cards needs `ceil(N / 9)` sheets of paper, or `ceil(N / 16)` with mini cards.

| File | Pages | Use |
| --- | --- | --- |
| `<deck>-fronts.pdf` | One per sheet | Manual printing, first pass |
| `<deck>-backs.pdf` | One per sheet | Manual printing, second pass |
| `<deck>.pdf` | Front, back, front, back | Automatic duplex, or checking on screen |

Every page has a small label in the margin, outside the cards, such as "Sheet 2 back". It shows which front and back belong together when the paper is reloaded.

Card positions on one sheet, long-edge flip:

```text
Page 1: fronts      Page 2: backs
+---+---+---+       +---+---+---+
| 1 | 2 | 3 |       | 3 | 2 | 1 |
+---+---+---+       +---+---+---+
| 4 | 5 | 6 |       | 6 | 5 | 4 |
+---+---+---+       +---+---+---+
| 7 | 8 | 9 |       | 9 | 8 | 7 |
+---+---+---+       +---+---+---+
```

Card 1 sits top left on the front page and top right on the back page. Turning the paper over sideways, like a book page, is the same as a long-edge flip.

### Position rules

Rows and columns count from 0.

| Flip setting | Back row | Back column | Back rotation |
| --- | --- | --- | --- |
| Flip on long edge (default) | same | `2 - col` | none |
| Flip on short edge | `2 - row` | same | 180° |

On a part-filled last sheet, unused slots stay blank on both sides. The mirroring still applies, so a single leftover card has its back at top right.

### Dimensions

| Item | A4 portrait | US Letter portrait |
| --- | --- | --- |
| Page | 210 × 297 mm | 215.9 × 279.4 mm |
| Card | 63 × 88 mm | 63 × 88 mm |
| Grid, 3 × 3 with no gaps | 189 × 264 mm | 189 × 264 mm |
| Side margins | 10.5 mm | 13.45 mm |
| Top and bottom margins | 16.5 mm | 7.7 mm |

- **Mini cards:** `--size mini` scales the whole card to 75%, 47.25 × 66 mm, in a 4 × 4 grid of 189 × 264 mm, the same size as the standard grid, so the margins are the standard ones. Backs follow the position rules with `3 - col` for long-edge flip and `3 - row` for short-edge flip. The border, text inset and type sizes scale with the card. See `specs/007-mini-card-layout/spec.md`.
- **Cut marks:** 3 mm lines in the margins, front pages only, never across a card.
- **Drift allowance:** home printers often shift the back by a millimetre or so. Every card has a 3 mm border in one shared colour, and text stays at least 5 mm from the edge.
- **Back offset:** `--back-dx` and `--back-dy` move all backs by a set number of millimetres to correct a printer's drift, up to 5 mm each way. The sheet label moves with them.
- **Test sheet:** `--calibrate` makes a two-sheet test deck of numbered outlines, in the chosen card size, with an arrow to the top of each page and a millimetre scale. It shows reload direction, sheet order and drift.

### Manual double-sided printing

1. Set the scale to 100% or "Actual size", never "Fit to page".
2. Print the fronts file and let the ink dry.
3. Put the stack back in the tray, turned over so the blank side gets printed.
4. Print the backs file with the same scale and paper settings.

Run these steps with the test deck on plain paper first, then fix what it shows:

| Test result | Fix |
| --- | --- |
| Back prints on top of the front | Turn the stack over in the tray |
| Back is upside down | Turn the stack 180° in the tray, or use `--flip short` |
| Sheet 2's back is on sheet 1 | Use `--backs-order reverse` |
| Back is shifted by a millimetre or two | Set `--back-dx` and `--back-dy` |

Pencil the working direction on the tray, then reload the same way every time.

## Card layout

All card types share one front template, so a new player always finds the roll in the same place.

Card fronts, not to scale. `(  )` is an empty circle:

```text
+------------------------------+   +------------------------------+
| Longsword                    |   | Fire Bolt                    |
+------------------------------+   +------------------------------+
|                              |   |                              |
| Art, 53 x 22 mm              |   | Art, 53 x 22 mm              |
|                              |   |                              |
+------------------------------+   +------------------------------+
|# Action ######################|   |# Action ######################|
+------------------------------+   +------------------------------+
| Martial melee weapon         |   | Evocation cantrip            |
+------------------------------+   +------------------------------+
| To hit        Slashing damage|   | To hit        Fire damage    |
| d20 + (  )    1d8 + (  )     |   | d20 + (  )    1d10           |
| STR + PROF    STR            |   | SPELL + PROF  no bonus       |
+------------------------------+   +------------------------------+
| Versatile.                   |   | Fire damage to one target.   |
| Two hands: roll 1d10 instead.|   | Tip: costs no spell slot.    |
+------------------------------+   +------------------------------+
| Melee, 5 ft                  |   | 120 ft, instant              |
+------------------------------+   +------------------------------+
```

### Front zones

Positions are measured from the top of the card, with 5 mm kept clear at each side.

| Zone | Position | Weapon | Spell | Magic item | Feat | Class feature |
| --- | --- | --- | --- | --- | --- | --- |
| Title bar | 5–10 mm | Name | Name | Name | Name | Name |
| Art | 11–33 mm | Image | Image, plus concentration and ritual badges | Image, plus attunement badge | Image | Image |
| Ability banner | 33–38 mm | Action type, any condition | Action type or casting time, any condition | Action type, longer time, "Trigger" or "Passive", then any condition | As on a magic item | As on a magic item |
| Type line | 39–44 mm | Category | School and level | Category and rarity | Category | Level, class and subclass |
| Rolls | 45–61 mm | To hit, damage | Up to two rolls | Up to two rolls | Up to two rolls, or "No roll of its own" | Up to two rolls, or "No roll of its own" |
| Text | 62–78 mm | Summary, properties, two-handed damage, tip | Summary, save result, tip | Summary, save result, base weapon's properties and two-handed damage, tip | Summary, save result, tip | Summary, save result, "By level", tip |
| Footer | 79–83 mm | Range | Range or area, duration | Range, duration, charges or "One use" | Range, how often it can be used | Range, how often it can be used |

### Ability banner

The banner under the art says when a card can be used. Its fill shows the kind, so it works in black and white:

| Kind | Cards | Look |
| --- | --- | --- |
| Active | Action, bonus action or a longer time | Solid dark, white text |
| Triggered | Reactions, and cards that take no action but need the player to act at a certain moment | Dark tag with white text, then dark text on white |
| Passive | Cards that work by themselves | Thin gold outline over the parchment |

The tag holds an icon and words in bold: "Action", "Bonus action", "Reaction", "Trigger", "Passive" or the longer time, which has no icon. The card's condition follows, such as "when your attack hits". A passive card without one says "always on". The [banner contract](../specs/011-ability-banner/contracts/banner.md) has the measurements.

### Circles

- White fill, 9 mm across, dark outline, always after a printed `+` or `DC`.
- A small label under each roll says what to add, such as "STR + PROF".
- Attack rolls include proficiency. Damage does not.
- Spell damage has no circle unless that spell adds a modifier.
- A number set by a magic item, such as DC 15, is printed with no circle and labelled "set by the item". On a feat, the label is "set by the feat", and on a class feature "set by the feature".
- A feat or class feature never changes the numbers on other cards. Its text says what to add and to which roll.
- A class feature's circle can hold the character's level in its class, labelled such as "FIGHTER LEVEL". Dice and uses that grow with level are printed for the level the feature comes at, and a "By level" line says how they grow. A filled deck fills circles only.
- Two-handed damage uses the same bonus as one-handed, so it is a line of text and needs no third circle.

### Back

The back holds the card name, full rules text, spell components, higher-level scaling and the card ID. Weapon backs also show the mastery property, under the heading "Only if you have Weapon Mastery", because not every character can use it. The back uses the same frame colour as the front.

| Zone | Position | Holds |
| --- | --- | --- |
| Title bar | 5–10 mm | Name |
| Rules | 11–78 mm | Rules, then scaling and components for a spell, mastery for a weapon, or attunement, charges and any base weapon's mastery for a magic item, or the prerequisite for a feat, or "By level" for a class feature |
| Footer | 79–83 mm | Card ID |

A deck can switch to one shared picture back with `"back": "art"` and the picture's path in `backArt`. The picture fills the 57 × 82 mm inside the border and should be at least 674 × 969 px. If it can't be used, the deck prints rules backs with a warning.

### Type sizes

Card names are 10 pt, dice 11 pt, body text at least 7 pt and labels at least 6 pt. Text is never shrunk below these to make it fit, except that a card name too long for one line shrinks just enough to fit, down to 8 pt.

### Visual style: classic high fantasy

The cards should look like pages from an illuminated spellbook: parchment, thin gold lines and jewel-coloured title bars. All frame art is original SVG, with no logos or layouts copied from an existing card game.

| Part | Treatment | Colour |
| --- | --- | --- |
| Outer border | Flat, same on every card and back | `#3A2A1C` |
| Card body | Parchment under a faint aged-paper texture of the frame's browns and gold, light enough to read easily | `#F6ECD4` |
| Art zone | Flat warm ivory behind the picture or type icon, with no texture | `#FBF7EC` |
| Ability banner | Dark brown, white, or only an outline | `#2B2118`, `#FFFFFF`, `#B08D3C` |
| Lines and corners | Thin gold rule, small leaf corners | `#B08D3C` |
| Body text | Dark brown | `#2B2118` |
| Circles | White fill, dark outline | `#FFFFFF`, `#2B2118` |
| Weapon title bar | Steel | `#4F5B66` |
| Magic item title bar | Midnight blue | `#1F2A44` |
| Feat title bar | Dark wine | `#4A0F2A` |
| Class feature title bar | Deep indigo | `#28104A` |
| Spell title bar | One colour per school | See below |

| School | Colour | School | Colour |
| --- | --- | --- | --- |
| Abjuration | `#2F5D8A` | Evocation | `#A3341F` |
| Conjuration | `#7A5C14` | Illusion | `#6A4A94` |
| Divination | `#3F6672` | Necromancy | `#3F5B3A` |
| Enchantment | `#9A3F6B` | Transmutation | `#7A4A22` |

Title bars use white text and hold only the card name, on one line. The action type is in the ability banner, in bold. Card names use Cinzel, and everything else uses Alegreya Sans, which stays readable at 7 pt. Both install from npm as `@fontsource` packages. Icons repeat what each colour means, so the cards still work in black and white.

## Data model

Cards hold the rules, and decks hold the character. The same Longsword card can print blank or filled in without being edited.

### Shared card fields

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Unique, such as `longsword`; also the card's file name |
| `type` | `weapon`, `spell`, `magic-item`, `feat` or `class-feature` | Picks the template |
| `edition` | `2014` or `2024` | Use 2024; one edition per deck |
| `name`, `typeLine` | string | Magic items have no `typeLine`; it is built from `category` and `rarity`. Feats have none either; it is built from `category`. Class features build it from `level`, `class` and `subclass` |
| `actionType` | `action`, `bonus` or `reaction` | Sets the icon; spells with longer casting times leave it out and use `castingTime`. Magic items, feats and class features always have it, with `null` for no action type |
| `abilityKind` | `triggered` or `passive` | Only on magic items, feats and class features whose `actionType` is `null` and that have no `activationTime`, and required there |
| `condition` | string | When the card applies, in the ability banner. Required on reactions and triggered cards. On a passive card it starts with "while" |
| `summary`, `tip` | string | Front text; `tip` is optional |
| `rules` | string | Back text |
| `rolls` | array, 0 to 2 | See below |
| `art` | file path | Optional; a type icon is used if empty |

**Weapons add:** `range` (normal and long), `properties`, `altDamage`, `mastery` (name and short text).

**Spells add:** `level`, `school`, `castingTime`, `range`, `area`, `duration`, `concentration`, `ritual`, `components`, `scaling`.

**Magic items add:** `category`, `rarity`, `attunement`, `activationTime`, `baseWeapon`, `ammunition`, `range`, `duration`, `charges` (most and how they come back) and `singleUse`. A magic weapon takes its range, properties, two-handed damage and mastery from its `baseWeapon` card. The [file guide](../specs/008-magic-item-cards/contracts/files.md) has the rules and examples.

**Feats add:** `category`, `prerequisite`, `activationTime`, `range` and `uses` (how often, in words). The [file guide](../specs/009-feat-cards/contracts/files.md) has the rules and examples.

**Class features add:** `class` (one of the twelve SRD classes), `subclass` (or `null`), `level` (1 to 20, when it is gained), `activationTime`, `range`, `uses` and `scaling` (how it grows with level, in words). The [file guide](../specs/010-class-feature-cards/contracts/files.md) has the rules and examples.

### Roll kinds

| `kind` | Prints | Circle formula |
| --- | --- | --- |
| `attack` | d20 + ◯ | Ability + `PROF` |
| `damage` | dice, with + ◯ if a formula is set | Ability, or none |
| `save` | target's save vs DC ◯ | `8 + PROF + SPELL` |
| `heal` | dice + ◯ | `SPELL` |
| `auto` | dice only, "always hits" | none |
| `named`, feats and class features only | its own heading, then dice, with + ◯ if a formula is set or "just the dice" if not | Any, or none |

On a magic item, feat or class feature, a formula of only whole numbers prints its total instead of a circle.

Formula terms are `STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA`, `PROF`, `SPELL`, `FINESSE` and whole numbers. `SPELL` is the character's spellcasting modifier. `FINESSE` is the higher of STR and DEX. Class features can also use `LEVEL`, the character's level in the card's class.

A roll can also set `count` for repeated dice. Magic Missile uses `count: 3` with `1d4 + 1`, which prints as "3 darts, 1d4 + 1 each" when `countLabel` is `darts`.

### Weapon example

```json
{
  "id": "longsword",
  "type": "weapon",
  "edition": "2024",
  "name": "Longsword",
  "typeLine": "Martial melee weapon",
  "actionType": "action",
  "summary": "A reliable blade for one or two hands.",
  "rules": "Versatile: use both hands to roll the larger damage die.",
  "rolls": [
    { "kind": "attack", "formula": ["STR", "PROF"] },
    { "kind": "damage", "dice": "1d8", "damageType": "slashing", "formula": ["STR"] }
  ],
  "altDamage": { "label": "Two hands", "dice": "1d10" },
  "range": { "normal": 5, "long": null },
  "properties": ["versatile"],
  "mastery": {
    "name": "Sap",
    "text": "On a hit, the target has Disadvantage on its next attack roll before your next turn starts."
  }
}
```

### Spell example

```json
{
  "id": "burning-hands",
  "type": "spell",
  "edition": "2024",
  "name": "Burning Hands",
  "typeLine": "Level 1 evocation",
  "level": 1,
  "school": "evocation",
  "actionType": "action",
  "castingTime": "Action",
  "summary": "Everyone in the cone saves.",
  "rules": "Each creature in a 15-foot cone makes a DEX save. It takes 3d6 fire damage on a failure, or half as much on a success.",
  "rolls": [
    { "kind": "save", "ability": "DEX", "onSuccess": "half", "formula": [8, "PROF", "SPELL"] },
    { "kind": "damage", "dice": "3d6", "damageType": "fire" }
  ],
  "range": "Self",
  "area": "15 ft cone",
  "duration": "Instant",
  "concentration": false,
  "ritual": false,
  "components": { "v": true, "s": true, "m": null },
  "scaling": "+1d6 for each slot level above 1"
}
```

### Deck example

```json
{
  "name": "Starter wizard",
  "edition": "2024",
  "fill": false,
  "back": "rules",
  "character": {
    "modifiers": { "STR": -1, "DEX": 2, "CON": 1, "INT": 3, "WIS": 1, "CHA": 0 },
    "proficiency": 2,
    "spellAbility": "INT",
    "proficientWeapons": []
  },
  "cards": [
    { "id": "burning-hands", "qty": 1 }
  ]
}
```

With `fill: false`, every circle prints empty and `character` can be left out. With `fill: true`, this wizard's Burning Hands prints DC 13, from 8 + 2 + 3. `proficientWeapons` lists weapon card IDs; any other weapon leaves out `PROF`, and its label says so, such as "STR, not proficient". Modifiers run from −5 to 10 and proficiency from 2 to 6. `fill` defaults to `false`, `back` to `rules` and `qty` to 1. `backArt` is optional, and is only used when `back` is `art`. A character with class features adds `classLevels`, such as `{ "fighter": 3, "rogue": 2 }`: each from 1 to 20, adding up to 20 or less. A negative total prints as `−1` inside the circle, after the usual `+`, and a total of zero prints as `+ 0`.

### Rules text

Use [SRD 5.2.1](https://dndbeyond.com/srd), the free System Reference Document for the 2024 rules. It is available under CC-BY-4.0, which requires attribution if you share the cards, so keep the credit in the project README. Spells outside the SRD need your own short summary.

## Generator

The generator is a TypeScript command-line tool that lays cards out in HTML and CSS, then prints them to PDF with Playwright's Chromium.

### Steps

1. **Load** the deck and the cards it names.
2. **Validate** everything against the schema. Stop on any error.
3. **Expand** quantities into one flat, ordered card list.
4. **Resolve** circle formulas to numbers, or leave them empty.
5. **Split** the list into groups of nine, or sixteen with mini cards.
6. **Render** each group as a front page, then its mirrored back page.
7. **Check** every text zone for overflow in the browser.
8. **Print** the combined, fronts and backs PDFs.

### Command

```bash
npm run cards -- --deck decks/starter-wizard.json --paper a4 --flip long --out out/starter-wizard.pdf
```

| Option | Values | Default |
| --- | --- | --- |
| `--deck` | deck file | required, except with `--calibrate` |
| `--paper` | `a4`, `letter` | `a4` |
| `--flip` | `long`, `short` | `long` |
| `--size` | `standard`, `mini` | `standard` |
| `--back-dx`, `--back-dy` | millimetres, `-5` to `5` | `0` |
| `--backs-order` | `same`, `reverse` (affects the backs file only) | `same` |
| `--calibrate` | makes the test deck only | off |
| `--out` | combined PDF path; the other two add `-fronts` and `-backs` | `out/<deck>.pdf`, or `out/calibration.pdf` with `--calibrate` |

Positive `--back-dx` moves backs right and positive `--back-dy` moves them down, as seen on the back page.

### Position function

```ts
function backSlot(slot: number, flip: "long" | "short") {
  const row = Math.floor(slot / 3);
  const col = slot % 3;
  return flip === "long"
    ? { row, col: 2 - col, rotate: 0 }
    : { row: 2 - row, col, rotate: 180 };
}
```

### Folders

```text
cards/weapons/*.json
cards/spells/*.json
cards/magic-items/*.json
cards/feats/*.json
cards/class-features/*.json
decks/*.json
assets/art/   assets/icons/   assets/fonts/
src/schema.ts   src/resolve.ts   src/impose.ts
src/render.ts   src/cli.ts
src/front.ts    src/back.ts      src/art.ts       src/fit.ts
src/templates/card.ts   src/templates/card.css
tests/
```

### PDF settings

Set the page size in CSS `@page` with zero margin, and turn on `preferCSSPageSize` and `printBackground`. Position everything in millimetres. Bundle fonts locally so cards look the same on every machine. Art should be at least 626 × 260 px, which is 300 dpi for the art zone.

## Validation and tests

A deck with errors produces no PDF, so a bad card never reaches the printer.

### Errors and warnings

| Problem | Result |
| --- | --- |
| Missing required field, unknown field or unknown formula term | Error, with file and field name |
| Card ID not found, in more than one card folder, or different from its file name | Error |
| Magic weapon with no base weapon, or one that has no card | Error |
| Magic item, feat or class feature with a fixed bonus in both its dice and its formula | Error |
| No `abilityKind` on a card that takes no action, or one on any other card | Error |
| No `condition` on a reaction or triggered card, or a passive one that doesn't start with "while" | Error |
| `LEVEL` on a card that isn't a class feature | Error |
| Class levels outside 1 to 20, or adding up to more than 20 | Error |
| Card listed twice in a deck | Error; use `qty` |
| More than 900 cards in a deck | Error |
| Character missing from the card fonts | Error, with card and character |
| Card edition differs from deck edition | Error |
| `fill: true` without the needed character stats or class levels | Error |
| Text overflows its zone | Error, with card, zone and overflow in mm |
| Missing or unreadable art | Warning; the type icon is used |
| `back` is `art`, but `backArt` is left out, missing or unreadable | Warning; rules backs are used |
| Art below 300 dpi | Warning |

### Test cards

| Card | 2024 values | What it proves |
| --- | --- | --- |
| Longsword | 1d8 slashing, 1d10 two-handed; Sap | Two circles plus two-handed text |
| Shortbow | 1d6 piercing, 80/320 ft, two-handed, needs arrows; Vex | DEX formula and normal/long range |
| Fire Bolt | Evocation cantrip, action, 120 ft, 1d10 fire; 2d10 at level 5, 3d10 at 11, 4d10 at 17 | Spell attack, damage with no circle |
| Burning Hands | Level 1 evocation, action, 15 ft cone, DEX save, 3d6 fire; +1d6 per slot level above 1 | Save DC circle, half damage, area |
| Cure Wounds | Level 1 abjuration, action, touch, heals 2d8 + ◯; +2d8 per slot level above 1 | Healing circle |
| Magic Missile | Level 1 evocation, action, 120 ft, 3 darts of 1d4 + 1 force; +1 dart per slot level above 1 | No attack roll, no circle, repeated dice |

All four spells need verbal and somatic components, and none needs concentration. Spell values come from [SRD 5.2.1](https://www.fantasygrounds.com/library/5e/dd-srd-5-2-1/spells).

The magic item test cards, in `decks/magic-items.json`:

| Card | 2024 values | What it proves |
| --- | --- | --- |
| Potion of Healing | Potion, common; bonus action; heals 2d4 + 2; one use | Healing with no circle |
| Wand of Fireballs | Wand, rare; attunement by a spellcaster; DC 15 DEX save, 8d6 fire; 7 charges | DC set by the item, charges |
| Staff of Fire | Staff, very rare; attunement; holder's spell save DC; 10 charges | DC circle, several powers |
| Cloak of Protection | Wondrous item, uncommon; attunement; +1 to AC and saving throws | Passive with a condition, no roll |
| Bag of Holding | Wondrous item, uncommon; holds up to 500 lb and 64 cubic feet | No badge, long rules |
| +1 Longsword | Weapon, uncommon; +1 to hit and damage | Magic weapon, proficiency |

The feat test cards, in `decks/feats.json`:

| Card | 2024 values | What it proves |
| --- | --- | --- |
| Alert | Origin; adds proficiency to Initiative | Named roll with a circle |
| Magic Initiate | Origin; two cantrips and one level 1 spell; can be taken more than once | Long rules, choices |
| Grappler | General; level 4+, Strength or Dexterity 13+ | Prerequisite, several benefits |
| Archery | Fighting style; +2 to attack rolls with ranged weapons | Passive, always on, changes another card's roll |
| Boon of Fate | Epic boon; level 19+; 2d4 bonus or penalty within 60 ft | Named roll with no circle, range, limited use |
| Boon of the Night Spirit | Epic boon; level 19+; Invisible as a bonus action in Dim Light or Darkness | Bonus action with an always-on benefit |

The class feature test cards, in `decks/class-features.json`:

| Card | 2024 values | What it proves |
| --- | --- | --- |
| Rage | Barbarian 1; bonus action; Resistance, Advantage on Strength checks and saves, +2 Rage damage (+3 at 9, +4 at 16); 2 uses, growing to 6 | No roll, uses, a By level line, long rules |
| Sneak Attack | Rogue 1; once per turn; 1d6 extra damage, +1d6 at every odd level | Named roll with no circle, dice that grow, triggered |
| Second Wind | Fighter 1; bonus action; heals 1d10 + Fighter level; 2 uses, growing to 4 | Class level circle |
| Bardic Inspiration | Bard 1; bonus action; 60 ft; a d6 (d8 at 5, d10 at 10, d12 at 15); uses equal to the Charisma modifier | Range, a die that grows, uses from an ability |
| Uncanny Dodge | Rogue 5; reaction; halve an attack's damage | Reaction, level above 1 |
| Improved Critical | Fighter 3, Champion; Critical Hit on a 19 or 20 | Subclass, passive, changes another card's roll |

### Acceptance checks

- [ ] 1, 9, 10 and 18 cards produce 2, 2, 4 and 4 combined pages, and 1, 1, 2 and 2 pages in each split file.
- [ ] In the combined file, odd pages contain only fronts and even pages only backs.
- [ ] With long-edge flip, card 1's back is at top right and upright.
- [ ] With short-edge flip, card 1's back is at bottom left and rotated 180°.
- [ ] A one-card deck has eight blank slots on each page.
- [ ] Page size is exact, within 0.2 mm for rounding in the PDF, and a printed card measures 63 × 88 mm.
- [ ] The same card prints an empty circle in a blank deck and the right number in a filled deck.
- [ ] With `--backs-order reverse`, only the backs file changes, and its last sheet comes first.
- [ ] A manual two-pass print of two sheets puts every back behind its own front, with drift inside the 3 mm border.

## Build order

Start with the page layout, because a double-sided print that doesn't line up makes the card design useless.

1. Page layout, mirroring, the three output files and the test deck, using plain numbered boxes. Print it by hand-feeding and measure. Card design can start before this print test, but no real cards are printed for use until it passes.
2. Schema, loader and the six test cards. `--deck` checks a deck and lists its cards, without PDFs.
3. Front template with circles, and overflow checks for the front. `--deck` makes the three PDFs, with
   placeholder backs and words where step 6 adds icons.
4. Back template, picture backs, and overflow checks for the back.
5. Filled decks from character stats.
6. High fantasy frame art, icons and colours.

After version 1: mini cards (`007-mini-card-layout`), magic item cards (`008-magic-item-cards`), feat cards (`009-feat-cards`), class feature cards (`010-class-feature-cards`), then the ability banner (`011-ability-banner`).

## Open decision

- [ ] Art source: your own, commissioned, or icons only for the first print? Until this is settled, use the type icons.
