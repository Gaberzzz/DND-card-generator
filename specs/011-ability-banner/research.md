# Research: Ability Banner

Nothing in the plan's Technical Context was left to clarify. These are the decisions behind it, and what was
checked on 2027-01-01.

## 1. Field names

- **Decision**: two new card fields, `abilityKind` (`triggered` or `passive`) and `condition` (text).
- **Rationale**: the spec asks a card for its kind only if no action or longer time decides it, so `active` is never
  written. `kind` and `ability` already mean something else inside `rolls`.
- **Alternatives considered**: writing the kind on all 350 cards, which repeats `actionType` and can contradict it;
  working the kind out from `uses` or the words in `summary`, which is how "Always on" ended up on cards such as
  Reckless Attack.

## 2. Where the kind is worked out

- **Decision**: one function in `src/front.ts` turns a card into its banner. `actionType` `reaction` is triggered;
  `action`, `bonus` and any longer time are active; anything else is the card's `abilityKind`.
- **Rationale**: `front.ts` already turns cards into words, and nothing else needs the kind.
- **Alternatives considered**: a new module, which the constitution's simplicity rule doesn't justify.

## 3. How the banner is drawn

- **Decision**: a new HTML zone between the art and the type line, with two cells: the icon and words, then the
  condition. CSS gives each kind its fills and edge.
- **Rationale**: the dark tag on a triggered banner is as wide as its words, which only the browser knows. The
  existing overflow check measures every cell in every zone, so a condition that is too long is reported with no
  new code. The parchment texture is under the zones, so a passive banner shows it.
- **Alternatives considered**: drawing it with the gold lines in `src/templates/frame.ts`, which can't know the
  width of the words.

## 4. Art zone

- **Decision**: 53 × 22 mm. The warning size becomes 626 × 260 px, because 22 mm at 300 dpi is 259.8 px.
- **Checked**: all 293 supplied pictures are 1252 × 568 px. Filling the new shape shows rows 24 to 544. Their symbols
  lie between rows 38 and 530, so all are whole, and no file changes.
- **Type icon**: the 14 mm icon and its word take about 17.5 mm, so they fit in 22 mm at their present size.
- **Alternatives considered**: laying the banner over the picture, which would hide the bottom of most symbols.

## 5. Icons

- **Decision**: `trigger` is a lightning bolt and `passive` is a check mark, both original.
- **Rationale**: both read well at 2.6 mm, and nothing like them is in use.
- **Alternatives considered**: a shield for passive, which is nearly the Abjuration icon; an infinity sign, which is
  close to the two rings of Attunement.

## 6. Does the text fit?

The widest banners were measured in the card font at 7 pt, with the padding in the
[banner contract](./contracts/banner.md). All 46 conditions fit.

| Card | Banner | Spare |
| --- | --- | --- |
| Counterspell | Reaction, when you see a creature cast a spell | 2.9 mm |
| Hellish Rebuke | Reaction, when a creature you see hurts you | 4.2 mm |
| Uncanny Dodge | Reaction, when an attacker you see hits you | 4.6 mm |

The 32 new summaries below were put through the real renderer with the rest of each card. There were no errors.

## 7. Are the conditions right?

Checked against the official [SRD 5.2.1 PDF](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf).

| Cards | Result |
| --- | --- |
| Divine, Searing and Shining Smite | "immediately after hitting" with a Melee weapon or an Unarmed Strike. Correct. |
| Ensnaring Strike | "immediately after hitting a creature with a weapon". Correct. |
| Counterspell, Hellish Rebuke | You must see the creature, so both conditions now say so. |
| Feather Fall | You or a creature you can see falls. "When a creature falls" covers both. |
| Shield | An attack hits you, or Magic Missile targets you. The banner gives the first. The back mentions the second. |
| Uncanny Dodge, Sneak Attack, Reckless Attack, both Unarmored Defenses, Unarmored Movement, Improved Critical, Alert, Grappler, Boon of Fate, Boon of the Night Spirit, Open Hand Technique | Correct. |

These were checked against the card's own rules text instead:

- **2014 versions**: Deflect Missiles ("ranged weapon attack", so the condition now says "ranged weapon"), Flurry of
  Blows, Ki, Crossbow Expert (2014), Mobile (2014) and Favored Enemy (2014).
- **Not in SRD 5.2.1**: Assassinate, Bonus Proficiencies, Dread Ambusher, Umbral Sight, Song of Rest, Storm Aura: Sea,
  Hail of Thorns and the party's own magic items.
- **Danger Sense and Jack of All Trades**: these cards had the 2014 rules without saying so, and now follow SRD 5.2.1 at
  the owner's request. Danger Sense no longer needs you to see the effect, so its condition is "while you aren't
  Incapacitated". Jack of All Trades covers only checks that use a skill you lack, so it leaves out Initiative.
- **Reckless Attack**: its condition was already correct, but its text had the 2014 rules, and now follows SRD 5.2.1 too.
  The Advantage covers every attack roll that uses Strength and lasts until the start of your next turn.
- **Expertise and Thieves' Cant**: both stay always on. Their text had the 2014 rules, and now follows SRD 5.2.1 too.

## 8. New summaries

These repeat a condition today. Feather Fall and the 13 passive cards without a condition keep their summary.

| Card | New `summary` |
| --- | --- |
| `assassinate` | Your attacks against it have Advantage. Any hit against a Surprised creature is a Critical Hit. |
| `danger-sense` | Advantage on every DEX saving throw, even against danger you can't see. |
| `dread-ambusher` | +10 ft Speed and one extra weapon attack with the Attack action. You also add WIS to every Initiative roll. |
| `open-hand-technique` | Knock the target Prone (DEX save), push it 15 ft (STR save), or stop its Reactions. |
| `reckless-attack` | You can gain Advantage on STR attack rolls until your next turn starts. Attacks against you have Advantage for just as long. |
| `sneak-attack` | Once per turn, with a Finesse or Ranged weapon. You need Advantage, or an ally next to the target and no Disadvantage. |
| `song-of-rest` | Each ally who spends Hit Dice and hears your music regains extra Hit Points. |
| `unarmored-defense-barbarian` | Your AC is 10 + DEX + CON. You can still use a Shield. |
| `unarmored-defense-monk` | Your AC is 10 + DEX + WIS. |
| `unarmored-movement` | Your Speed increases by 10 ft. |
| `alert` | The roll includes your Proficiency Bonus. After rolling, you can swap Initiative with a willing ally. |
| `boon-of-fate` | Whether it succeeds or fails, add 2d4 to the roll or subtract it. It can be your roll or another creature's. |
| `grappler` | Once per turn, the hit can both deal damage and grapple. You have Advantage on attack rolls against a creature you grapple. |
| `cloak-of-protection` | +1 to your Armor Class and to every saving throw. |
| `the-fifth-string` | The spell echoes onto a second target for free. Roll a d6: 3–6 you choose, 1–2 a random creature in range. |
| `the-unanimous-coin` | Everyone closes their eyes and votes: thumbs up to share, thumbs down to be greedy. |
| `the-unfinished-lesson` | Once per turn, say "Again" to start a pile of 1d6. Each hit adds 1d6, up to 5d6. A miss deals the pile to you. |
| `deflect-missiles` | Reduce the attack's damage. At 0, catch the missile and spend 1 ki to throw it back. |
| `uncanny-dodge` | Halve the attack's damage against you. |
| `counterspell` | The creature saves, or its spell fails. |
| `hellish-rebuke` | The creature is engulfed in flames. |
| `shield` | Gain +5 AC until your next turn starts. |
| `divine-smite` | Add radiant damage to the hit. Works with a melee weapon or an Unarmed Strike. |
| `ensnaring-strike` | On a failure, the target is Restrained by thorny vines. |
| `hail-of-thorns` | The target and everyone within 5 ft of it save. |
| `searing-smite` | The target burns, taking 1d6 fire at the start of each of its turns. |
| `shining-smite` | The target glows, and attacks against it have Advantage. |
| `flurry-of-blows` | Spend 1 ki to make two Unarmed Strikes instead of one. |
| `storm-aura-sea` | Choose one other creature in your aura when you enter the rage, and as a Bonus Action on later turns. |
| `crossbow-expert-2014` | Fire a hand crossbow. You also ignore crossbow loading, and fire within 5 ft of an enemy without Disadvantage. |
| `boon-of-the-night-spirit` | Turn Invisible until you act. While you're there, you also resist all damage except Psychic and Radiant. |
| `puddles-cork` | Pull the cork and your aura deals 2d6. Each turn, roll a d6: 1–2 Puddle picks the nearest creature, 3–4 you stay in control, 5–6 one extra attack. |
