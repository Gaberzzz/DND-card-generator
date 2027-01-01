# D&D Card Generator

A command-line tool that turns card data into PDFs of trading-card-size D&D cards. It has two jobs:

- **Prints a deck**: reads weapon, spell, magic item, feat and class feature cards from files, checks them, and makes the PDFs.
  Fronts show what to roll, and backs hold the full rules, in a classic high fantasy look.
- **Makes a calibration deck**: two sheets of numbered boxes that show whether your printer puts each
  back behind its own front.

Before you print cards for real use, check that the calibration deck lines up on your printer.

The full plan is in [docs/product-spec.md](docs/product-spec.md).

## Setup

You need [Node.js](https://nodejs.org) 22.18 or later.

```bash
npm ci
npx playwright install chromium
```

The second command installs the browser that makes the PDFs.

## Print a deck

```bash
npm run cards -- --deck decks/test-cards.json
```

This checks the deck, lists its cards and saves three files, named after the deck file:

| File | Use |
| --- | --- |
| `out/test-cards-fronts.pdf` | Manual printing, first pass |
| `out/test-cards-backs.pdf` | Manual printing, second pass |
| `out/test-cards.pdf` | Automatic double-sided printing, or checking on screen |

`decks/spells-cantrips.json` and `decks/spells-level-1.json` to `decks/spells-level-5.json` have one card
for every 2024 SRD spell of that level, 255 in all. Each card's rules are the SRD text, or a shorter
summary where the full text doesn't fit on the back. A spell that lets you choose its damage type, such as
Chromatic Orb, gives its damage dice in the front text instead of in a damage box.

`decks/weapons.json` has one card for every weapon in the 2024 rules, all with art except Longsword and
Shortbow. The Blowgun deals 1 damage plus your DEX modifier, with no dice, so its card has only a to-hit
circle and says so in its text.

`decks/magic-items.json` has six magic items: Potion of Healing, Wand of Fireballs, Staff of Fire, Cloak of
Protection, Bag of Holding and +1 Longsword.

`decks/feats.json` has six feats: Alert, Magic Initiate, Grappler, Archery, Boon of Fate and Boon of the Night
Spirit.

`decks/class-features.json` has six class features: Rage, Sneak Attack, Second Wind, Bardic Inspiration,
Uncanny Dodge and Improved Critical.

All the options for the [calibration deck](#make-the-calibration-deck) work here too, such as
`--paper letter`. A deck can have up to 900 cards.

### Mini cards

`--size mini` prints every card at 75%, 47.25 × 66 mm, sixteen to a sheet in 4 columns and 4 rows. A mini
card is the standard card shrunk evenly, so everything stays in the same place and a card that fits as
standard fits as mini. Its border is 2.25 mm, so there is less room for printer drift.

```bash
npm run cards -- --deck decks/starter-wizard.json --size mini
```

The mini layout needs its own test print. Before you print mini cards for use, make the mini calibration
deck with `npm run cards -- --calibrate --size mini`, print it by hand on both sides, and check that all 32
backs are behind their fronts.

It also warns that these cards have no art yet. A warning doesn't stop the run. An error does, and then
no PDFs are saved. Each error gives the file, the field and what belongs there:

```text
Error: cards/spells/fire-bolt.json: level: 12 isn't accepted. Use a whole number from 0 to 9.
```

One run lists every mistake in the data. Checks on whether text fits come after that. Places in a list
count from 0, so `rolls[0]` is the first roll.

### If text doesn't fit

Text is never cut off or made smaller. Instead, the run stops and says how far over it is:

```text
Error: cards/spells/fire-bolt.json: front text: 2.4 mm too tall. Shorten summary or tip.
```

`front text` is the side and the part of the card. A line of ordinary text is about 2.8 mm tall. The
[front guide](specs/003-card-front-template/contracts/card-front.md) and the
[back guide](specs/004-card-back-template/contracts/card-back.md) show every part and what goes in it.

For `back rules`, shorten the fields that the message names. That part has room for about 900 characters
of rules on a spell with one line of scaling.

You may also see that the card fonts don't have a character. They cover English and most western
European letters, so use another character.

## Read a card

Write a number in each circle and add it to the dice. The label underneath says what to add up:

| Label | Write |
| --- | --- |
| STR, DEX, CON, INT, WIS or CHA | That ability's modifier, not its score |
| PROF | Your proficiency bonus. For a weapon, magic or not, leave it out if you aren't proficient |
| SPELL | The modifier of the ability you cast spells with |
| higher STR/DEX | Whichever of the two modifiers is higher |
| FIGHTER LEVEL, ROGUE LEVEL and so on | Your level in that class, not your total level |

For example, with STR +3 and a proficiency bonus of +2, "STR + PROF" is 5, so you roll `d20 + 5` to hit.
A circle after `DC` is the number a target has to reach to save. "No bonus" and "always hits" mean there
is nothing to write. "Set by the item" means a magic item's own number is already printed, such as `DC 15`,
"set by the feat" means the same on a feat, and "set by the feature" on a class feature. "Just the dice" means you roll them and add nothing.

A deck can fill the circles in for one character instead. See [Fill in a deck](#fill-in-a-deck).

The back has the full rules and the card's ID. A spell also shows what changes "At higher levels", if
anything does, and its components. A weapon's mastery property is under "Only if you have Weapon Mastery",
because not every character can use it.

A magic item's type line gives its kind and rarity. The back says who can attune to it and how its charges come
back.

A feat's roll has its own heading, such as "Initiative" on Alert. "No roll of its own" means the feat gives you
nothing extra to roll, though it may change another roll. The back says what a character needs before taking it.

**A feat never changes the numbers on your other cards**, even in a filled deck. For example, Archery adds 2 to
attack rolls with ranged weapons, so add 2 yourself to the to-hit roll on your Shortbow card.

A class feature's type line gives the class and the level it comes at, such as "Level 1 Rogue", and its
subclass if it has one, such as "Level 3 Fighter, Champion". "No roll of its own"
means the same as on a feat. The dice and uses are the ones you get at that level. "By level" says how they
grow, so a level 5 Rogue reads Sneak Attack's "By level" line and rolls 3d6, not the printed 1d6. **A filled
deck doesn't change the dice or uses**; only the circles. The back repeats the "By level" line after the rules.

**A class feature never changes the numbers on your other cards either.** For example, Improved Critical makes
a 19 a Critical Hit with your weapons, but your weapon cards still say nothing about it.

### When to use it

The banner under the picture says when you can use a card. Its look tells the three kinds apart, in colour or in
black and white:

| Banner | Kind | What it means |
| --- | --- | --- |
| Solid dark | Active | You choose to use it, and it takes the action or time in the banner |
| Dark tag, white rest | Triggered | Wait for what the white part says, such as "when your attack hits". A reaction is triggered too, and it takes your reaction |
| Outline only | Passive | It works by itself, "always on" or while the banner's words are true, such as "while you wear no armor" |

An active card can also say when you can use it, such as "Bonus action" and "right after a melee hit". The bottom
line says how often you can use a card, if that is limited.

## Know the icons

Cards have a parchment body, a thin gold frame and a coloured title bar: steel for weapons,
midnight blue for magic items, dark wine for feats, deep indigo for class features, and one colour for each
school of magic. Every colour
is repeated by an icon, and every icon by a word, so the cards work just as well printed in black and white.

A faint aged-paper texture lies over the parchment and title bars. It is `assets/frame/texture.png`, an
original picture made from noise. To change it, edit and run `node scripts/make-texture.ts`. The tests
check that text stays easy to read on it. The texture uses a little more ink than plain parchment.

| Icon | Means | Where it shows |
| --- | --- | --- |
| <img src="assets/icons/weapon.svg" width="24" alt="weapon"> | A weapon | Type line, and the art space of a weapon with no picture |
| <img src="assets/icons/magic-item.svg" width="24" alt="magic item"> | A magic item | Type line, and the art space of a magic item with no picture |
| <img src="assets/icons/feat.svg" width="24" alt="feat"> | A feat | Type line, and the art space of a feat with no picture |
| <img src="assets/icons/class-feature.svg" width="24" alt="class feature"> | A class feature: rising bars for gaining levels | Type line, and the art space of a class feature with no picture |
| <img src="assets/icons/action.svg" width="24" alt="action"> | Takes your action | Banner under the picture |
| <img src="assets/icons/bonus.svg" width="24" alt="bonus"> | Takes your bonus action | Banner under the picture |
| <img src="assets/icons/reaction.svg" width="24" alt="reaction"> | Takes your reaction | Banner under the picture |
| <img src="assets/icons/trigger.svg" width="24" alt="trigger"> | Use it when something happens, with no action | Banner under the picture |
| <img src="assets/icons/passive.svg" width="24" alt="passive"> | Works by itself | Banner under the picture |
| <img src="assets/icons/concentration.svg" width="24" alt="concentration"> | Needs concentration | Badge on the picture |
| <img src="assets/icons/ritual.svg" width="24" alt="ritual"> | Can be cast as a ritual | Badge on the picture |
| <img src="assets/icons/attunement.svg" width="24" alt="attunement"> | Needs attunement before it works | Badge on the picture |

A spell shows its school's icon on its type line, and in the art space when it has no picture:

| Icon | School | Title bar | Icon | School | Title bar |
| --- | --- | --- | --- | --- | --- |
| <img src="assets/icons/abjuration.svg" width="24" alt="abjuration"> | Abjuration | Blue | <img src="assets/icons/evocation.svg" width="24" alt="evocation"> | Evocation | Red |
| <img src="assets/icons/conjuration.svg" width="24" alt="conjuration"> | Conjuration | Ochre | <img src="assets/icons/illusion.svg" width="24" alt="illusion"> | Illusion | Purple |
| <img src="assets/icons/divination.svg" width="24" alt="divination"> | Divination | Teal | <img src="assets/icons/necromancy.svg" width="24" alt="necromancy"> | Necromancy | Green |
| <img src="assets/icons/enchantment.svg" width="24" alt="enchantment"> | Enchantment | Rose | <img src="assets/icons/transmutation.svg" width="24" alt="transmutation"> | Transmutation | Brown |

A spell with a longer casting time, such as "1 minute", shows the time in its banner, with no icon.

The icons are original drawings in `assets/icons/`. To redraw one, follow the
[icon rules](specs/006-high-fantasy-style/contracts/icons.md). A broken icon stops every run with a
message that names the file.

## Fill in a deck

Set `"fill": true` and add your character to the deck, and every circle prints your number. The card files
don't change, so the same cards still print blank in another deck. `decks/starter-wizard.json` is an
example:

```json
"fill": true,
"character": {
  "modifiers": { "STR": -1, "DEX": 2, "CON": 1, "INT": 3, "WIS": 1, "CHA": 0 },
  "proficiency": 2,
  "spellAbility": "INT",
  "proficientWeapons": ["shortbow"]
}
```

A character with class features also gives a level for each class they have, so a Fighter 3 / Rogue 2 writes
`"classLevels": { "fighter": 3, "rogue": 2 }`.

| Field | What to write |
| --- | --- |
| `modifiers` | Each ability's modifier, from −5 to 10, not its score |
| `proficiency` | Your proficiency bonus, from 2 to 6 |
| `spellAbility` | The ability you cast spells with, such as `INT` |
| `proficientWeapons` | The IDs of the weapon cards you are proficient with. For a magic weapon, list its base weapon, such as `longsword`. Leave the list empty if there are none |
| `classLevels` | Your level in each class, from 1 to 20, such as `{ "fighter": 3 }`. Together they add up to 20 or less |

You only need the fields your cards use. If one is missing, the run stops and says which field and which
cards need it.

Each part of a label adds:

| Label | Adds |
| --- | --- |
| STR, DEX, CON, INT, WIS or CHA | That modifier |
| higher STR/DEX | The higher of the two modifiers |
| SPELL | The modifier of `spellAbility` |
| PROF | `proficiency` on a spell, magic item, feat or class feature, and on a weapon listed in `proficientWeapons`. A magic weapon counts if its base weapon is listed |
| FIGHTER LEVEL, ROGUE LEVEL and so on | That class's number in `classLevels`. Only class features have it |
| A number | That number |

On any other weapon, `PROF` adds nothing, and the label says "not proficient", such as "STR, not
proficient". A negative total prints inside the circle with a minus sign, after the usual `+`, so
`d20 +` and a circle holding `−1` means you roll a d20 and take away 1.

## Add a card

1. Copy the most similar file in `cards/weapons/`, `cards/spells/`, `cards/magic-items/`, `cards/feats/` or
   `cards/class-features/`.
2. Name the copy after the card's ID, such as `battleaxe.json`, and set `id` to `battleaxe`.
3. Change the other fields. The [file guide](specs/002-card-data-loader/contracts/files.md) lists each
   one and what it accepts. [Magic items](specs/008-magic-item-cards/contracts/files.md),
   [feats](specs/009-feat-cards/contracts/files.md) and
   [class features](specs/010-class-feature-cards/contracts/files.md) have their own guides.
4. Add the card to a deck file, such as `{ "id": "battleaxe", "qty": 2 }`, and check the deck.

Write circle amounts as formulas, such as `["STR", "PROF"]`. A character's own numbers go in the deck,
so that anyone can use the same card.

A magic item's own numbers go in the card. Write a save DC of 15 as `"formula": [15]`, and it prints as
`DC 15` with no circle. A magic weapon names its `baseWeapon`, which brings in the range, properties and
mastery of that weapon's card.

A feat must give its `prerequisite`, or `null` if it has none. For a roll that isn't an attack, damage, healing
or a save, use the `named` kind with a `heading`. Leave out your own choices, such as which spells you picked.

A class feature gives its `class`, the `level` it comes at, and its `subclass`, or `null` for a feature of the
class itself. Write the dice and uses for that level, and how they grow in `scaling`. Write the character's
level in the card's class as `LEVEL`, such as `"formula": ["LEVEL"]` for Second Wind's 1d10 plus your Fighter
level. Only class features can use `LEVEL`.

### Say when a card applies

A card's `actionType`, or its longer time, decides its banner. Two more fields fill in the rest:

- **`condition`** is a few words on when the card can be used, such as `"when your attack hits"`. It has to fit on
  one line beside the icon. A reaction always needs one. Don't repeat it in `summary`.
- **`abilityKind`** is for a magic item, feat or class feature that takes no action, with `"actionType": null` and no
  `activationTime`. Use `"triggered"` if the player has to notice a moment and do something then, and give that moment
  as the `condition`. Use `"passive"` if it works by itself. A passive `condition` starts with "while", and without
  one the card says "always on".

The [file guide](specs/011-ability-banner/contracts/files.md) has examples. If you wrote reactions or cards that take
no action before the banner was added, the run stops and names the field that each one needs.

### Add art

Set the card's `art` to a picture's path from the project folder, such as `"art": "assets/art/axe.png"`.
Use a PNG, JPEG or WebP picture of at least 626 × 260 px. It fills a 53 × 22 mm space, and anything
outside that shape is cropped evenly. A smaller picture may look blurry, so the tool warns you. Without a
usable picture, the card shows its type icon, the weapon, magic item, feat, class feature or school icon,
with "Weapon", "Magic item", "Feat", "Class feature" or "Spell" under it, and the tool warns you.

### Ready-made rules data and art

`data/srd-5.2/` holds every weapon in the 2024 SRD (38) and every SRD spell from cantrips to level 5 (255),
fetched from the [Open5e API](https://api.open5e.com). Use them as the source when you write new card
files. They aren't card files themselves, and the generator doesn't read them.

`assets/art/weapons/` and `assets/art/spells/` have a picture for each one, named after its ID, such as
`"art": "assets/art/spells/fireball.png"`. Each is an icon from [game-icons.net](https://game-icons.net),
and [assets/art/CREDITS.md](assets/art/CREDITS.md) lists the icon and author of every file.

To fetch them again, or after changing an icon in `scripts/art-icons.json`, run this. It needs network
access:

```bash
node scripts/fetch-srd.ts
```

### Use one picture for every back

A deck can show a picture on its backs instead of rules. Add both fields to the deck file:

```json
"back": "art",
"backArt": "assets/art/back.png"
```

Use a PNG, JPEG or WebP picture of at least 674 × 969 px. It fills the 57 × 82 mm inside the border and is
cropped evenly. These backs have no words, so the full rules and weapon mastery aren't printed anywhere. If
the picture can't be used, the deck prints rules backs and a warning says why.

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
| `--size` | `standard`, `mini` (sixteen 75% cards per sheet) | `standard` |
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
design of each feature is in [specs](specs).

## Rules content

This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the
Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative
Commons Attribution 4.0 International License, available at
https://creativecommons.org/licenses/by/4.0/legalcode.

## Card art

Card pictures in `assets/art/weapons/` and `assets/art/spells/` are icons from
[game-icons.net](https://game-icons.net), made by Lorc, Delapouite, Sbed, Skoll, Carl Olsen, Cathelineau,
DarkZaitzev and Zeromancer. They are licensed under
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), except Zeromancer's, which are CC0, and were
recoloured for these cards. [assets/art/CREDITS.md](assets/art/CREDITS.md) gives the source of each file.
