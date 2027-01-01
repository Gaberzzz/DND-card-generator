# Quickstart: Check the Ability Banner

Run everything from the project folder, after `npm ci`. Field rules, drawing and messages are in
[contracts/](./contracts/).

## 1. Automated checks

Run these side by side. Each test part uses different files, so they don't affect each other:

```bash
npm run typecheck
```

```bash
node --test --test-concurrency=2 $(ls tests/*.test.ts | grep -v '/pdf')
```

```bash
node --test --test-concurrency=2 tests/pdf*.test.ts
```

Expect no failures. `npm test` runs the same tests in one go.

## 2. The three kinds

```bash
npm run cards -- --deck decks/class-features.json
```

Open `out/class-features-fronts.pdf` and compare it with the [banner contract](./contracts/banner.md):

| Card | Banner |
| --- | --- |
| Rage, Second Wind, Bardic Inspiration | Solid dark, bonus action icon, "Bonus action" |
| Sneak Attack | Dark tag with a bolt, "Trigger", then "when your attack hits" on white |
| Uncanny Dodge | Dark tag with the reaction icon, "Reaction", then "when an attacker you see hits you" |
| Improved Critical | Outline only, check mark, "Passive", "always on" |

No type line has anything at its right. Look at the page in greyscale as well: the kinds still differ.

## 3. Every deck

Run each deck in `decks/`, on A4 and Letter and in both sizes. Expect exit code 0 and no new warnings. Look at
`ray2`, `ren2`, `tedona`, `darius` and `aiai`, which hold the party's cards, for cropped art and cramped banners.

## 4. Mistakes

Change one thing at a time in a copy of the project. Each run must exit with code 1, print the message from the
[message contract](./contracts/messages.md) and write no PDF:

- Sneak Attack without `abilityKind`
- Sneak Attack without `condition`
- Second Wind with `"abilityKind": "passive"`
- The Monk's Unarmored Defense with the condition "if you wear no armor"
- Alert with a condition of 60 letters

## 5. Paper

The manual print tests for standard and mini cards are still **not done**, and neither is SC-006, which needs a person
new to the game. Report them as not done, and don't print cards for use until the test for their size passes.
