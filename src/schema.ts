// The shape of card and deck files. Each field's `error` says what it accepts, and `wording` turns that
// into a message. Checks that need more than one file are in load.ts.

import { z } from "zod";

export const TYPES = ["weapon", "spell", "magic-item", "feat", "class-feature"] as const;
export const EDITIONS = ["2014", "2024"] as const;
export const ABILITIES = ["STR", "DEX", "CON", "INT", "WIS", "CHA"] as const;
const TERMS = [...ABILITIES, "PROF", "SPELL", "FINESSE"] as const;
/** The character's level in the card's own class. Only class features can use it. */
const LEVEL = "LEVEL";
const ACTIONS = ["action", "bonus", "reaction"] as const;
/** What a card that takes no action has to say about itself. Any other card's kind follows from its action or time. */
const KINDS = ["triggered", "passive"] as const;
const SCHOOLS = [
  "abjuration", "conjuration", "divination", "enchantment",
  "evocation", "illusion", "necromancy", "transmutation",
] as const;
const CATEGORIES = [
  "armor", "potion", "ring", "rod", "scroll", "staff", "wand", "weapon", "wondrous item",
] as const;
const FEAT_CATEGORIES = ["origin", "general", "fighting style", "epic boon"] as const;
export const CLASSES = [
  "barbarian", "bard", "cleric", "druid", "fighter", "monk",
  "paladin", "ranger", "rogue", "sorcerer", "warlock", "wizard",
] as const;
const RARITIES = ["common", "uncommon", "rare", "very rare", "legendary", "artifact"] as const;
const PROPERTIES = [
  "ammunition", "finesse", "heavy", "light", "loading", "reach", "thrown", "two-handed", "versatile",
] as const;
const DAMAGE_TYPES = [
  "acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic",
  "piercing", "poison", "psychic", "radiant", "slashing", "thunder",
] as const;

export type Ability = (typeof ABILITIES)[number];
type NamedTerm = (typeof TERMS)[number] | typeof LEVEL;
export type Term = NamedTerm | number;

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DICE = /^[1-9]\d*d(4|6|8|10|12|20)( *\+ *[1-9]\d*)?$/;

export const isId = (value: unknown): value is string => typeof value === "string" && ID.test(value);
export const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  (list as readonly unknown[]).includes(value);

// Building blocks

const TEXT = "text that isn't blank";
const text = z.string({ error: TEXT }).trim().min(1, { error: TEXT });
const yesNo = z.boolean({ error: "true or false" });
const choices = (values: readonly string[]) =>
  values.length > 2 ? `one of ${values.join(", ")}` : values.join(" or ");
const oneOf = <const T extends readonly string[]>(values: T) => z.enum(values, { error: choices(values) });
const list = <T extends z.ZodType>(item: T) => z.array(item, { error: "a list in [ ]" });

function whole(min: number, max = Infinity) {
  const error = `a whole number ${max === Infinity ? `of ${min} or more` : `from ${min} to ${max}`}`;
  const number = z.int({ error }).min(min, { error });
  return max === Infinity ? number : number.max(max, { error });
}

const id = z.string({ error: "an ID" }).regex(ID, {
  error: "an ID of lower-case letters and digits, with single hyphens between them, such as fire-bolt",
});
const edition = z.enum(EDITIONS, { error: EDITIONS.map((year) => `"${year}"`).join(" or ") });
/** Blank counts as left out. */
const picture = z.string({ error: "an image path" }).transform((path) => path.trim() || undefined).optional();
const dice = z.string({ error: "dice, such as 1d8" }).regex(DICE, {
  error: "dice, such as 1d8 or 1d4 + 1, using d4, d6, d8, d10, d12 or d20",
});
/** Marks a message that already says everything, so the value isn't added to it. */
const complete = { params: { complete: true } };
// Not z.custom, because its errors stop the "at most 2 rolls" rule from running.
const term = z.unknown()
  .refine((value) => value !== LEVEL, { error: `"${LEVEL}" can only be used on a class feature`, abort: true, ...complete })
  .refine((value) => value === LEVEL || Number.isSafeInteger(value) || isOneOf(TERMS, value), {
    error: `a whole number or one of ${TERMS.join(", ")}`,
  }) as unknown as z.ZodType<Term>;
const classTerm = z.unknown().refine((value) => Number.isSafeInteger(value) || value === LEVEL || isOneOf(TERMS, value), {
  error: `a whole number or one of ${[...TERMS, LEVEL].join(", ")}`,
}) as unknown as z.ZodType<Term>;
const formulaOf = (anyTerm: z.ZodType<Term>) => list(anyTerm).min(1, { error: "a list with at least one formula term" });
const formula = formulaOf(term);

// Rules between fields. `when` makes them run even if something else is wrong, so that one mistake
// doesn't hide another. That means they can be given any value.

const always = { when: () => true };
const has = (value: unknown, field: string) =>
  typeof value === "object" && value !== null && Object.hasOwn(value, field);

const repeated = { count: whole(2).optional(), countLabel: text.optional() };
const paired = <T extends z.ZodType>(roll: T) =>
  roll
    .refine((value) => has(value, "count") || !has(value, "countLabel"), {
      path: ["count"], error: "missing, but countLabel needs it", ...always, ...complete,
    })
    .refine((value) => has(value, "countLabel") || !has(value, "count"), {
      path: ["countLabel"], error: "missing, but count needs it", ...always, ...complete,
    });

const damageType = oneOf(DAMAGE_TYPES);
const kindsWith = (formula: ReturnType<typeof formulaOf>) => [
  z.strictObject({ kind: z.literal("attack"), formula }),
  paired(z.strictObject({ kind: z.literal("damage"), dice, damageType, formula: formula.optional(), ...repeated })),
  z.strictObject({ kind: z.literal("save"), ability: oneOf(ABILITIES), onSuccess: oneOf(["half", "none"]), formula }),
  paired(z.strictObject({ kind: z.literal("heal"), dice, formula, ...repeated })),
  paired(z.strictObject({ kind: z.literal("auto"), dice, damageType, ...repeated })),
] as const;
const rollKinds = kindsWith(formula);
const roll = z.discriminatedUnion("kind", rollKinds);
/** Feats and class features can also have a roll that isn't an attack, damage, healing or a save, such as Initiative. */
const namedWith = (formula: ReturnType<typeof formulaOf>) =>
  z.strictObject({ kind: z.literal("named"), heading: text, dice, formula: formula.optional() });
const featRoll = z.discriminatedUnion("kind", [...rollKinds, namedWith(formula)]);
const classFormula = formulaOf(classTerm);
/** Class feature rolls can also use LEVEL. */
const classRoll = z.discriminatedUnion("kind", [...kindsWith(classFormula), namedWith(classFormula)]);

const listOfRolls = <T extends z.ZodType>(item: T) =>
  list(item).refine((rolls) => !Array.isArray(rolls) || rolls.length <= 2, {
    error: "a card can have at most 2 rolls", ...always, ...complete,
  });

const everyCard = {
  id,
  edition,
  name: text,
  summary: text,
  tip: text.optional(),
  rules: text,
  rolls: listOfRolls(roll),
  art: picture,
  condition: text.optional(),
};

// When a card applies. A rule is skipped if the card's kind isn't known, because that is already reported.

type Rule = [passes: (value: unknown) => boolean, problem: { path: string[]; error: string }];
type Use = { actionType?: unknown; abilityKind?: unknown; condition?: unknown } | undefined;
const withRules = <T extends z.ZodType>(card: T, rules: Rule[]): T =>
  rules.reduce((checked, [passes, problem]) => checked.refine(passes, { ...problem, ...always, ...complete }) as T, card);

const takesNoAction = (value: unknown) => (value as Use)?.actionType === null && !has(value, "activationTime");
const isKind = (value: unknown, kind: (typeof KINDS)[number]) => takesNoAction(value) && (value as Use)?.abilityKind === kind;

const CONDITION_RULES: Rule[] = [
  [(value) => (value as Use)?.actionType !== "reaction" || has(value, "condition"), {
    path: ["condition"], error: 'missing. Say when the reaction can be used, such as "when an attack hits you"',
  }],
  [(value) => !isKind(value, "triggered") || has(value, "condition"), {
    path: ["condition"], error: 'missing. Say what triggers it, such as "when your attack hits"',
  }],
  [(value) => {
    const condition = (value as Use)?.condition;
    return !isKind(value, "passive") || typeof condition !== "string" || /^\s*($|while\s)/.test(condition);
  }, { path: ["condition"], error: 'must start with "while" on a passive card, or be left out if it is always on' }],
];

const givesKind = (value: unknown) => isOneOf(KINDS, (value as Use)?.abilityKind);
/** For the types that can take no action. */
const ABILITY_RULES: Rule[] = [
  [(value) => !takesNoAction(value) || has(value, "abilityKind"), {
    path: ["abilityKind"], error: "missing. Use triggered or passive, because this card takes no action",
  }],
  [(value) => !givesKind(value) || !isOneOf(ACTIONS, (value as Use)?.actionType), {
    path: ["abilityKind"], error: "can only be used when actionType is null",
  }],
  [(value) => !givesKind(value) || (value as Use)?.actionType !== null || !has(value, "activationTime"), {
    path: ["abilityKind"], error: "can't be used with activationTime. Keep one",
  }],
  ...CONDITION_RULES,
];

const isFeet = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 1;
const LONG = "a whole number of feet, or null";
const range = z
  .strictObject({ normal: whole(1), long: z.int({ error: LONG }).min(1, { error: LONG }).nullable() })
  .refine((value) => !isFeet(value?.normal) || !isFeet(value.long) || value.long > value.normal, {
    path: ["long"], error: "must be larger than normal, or null", ...always, ...complete,
  });

// Magic items and feats

/** True if no character changes what the formula adds up to. */
export const isFixed = (formula: readonly unknown[]) =>
  formula.length > 0 && formula.every((term) => typeof term === "number");

/** Dice that already hold a bonus can't have a fixed one as well, because the card would add both. */
const bonusOnce = <T extends z.ZodType<{ dice?: unknown; formula?: unknown }>>(anyRoll: T) => anyRoll.refine((value) =>
  !(typeof value?.dice === "string" && value.dice.includes("+") && Array.isArray(value.formula) && isFixed(value.formula)), {
  path: ["dice"],
  error: "already has a bonus, so it can't have a formula of only whole numbers too. Put the whole bonus in formula",
  ...always,
  ...complete,
});

const ATTUNEMENT = 'true, false or who can attune, such as "a spellcaster"';
const NO_ACTION = "action, bonus, reaction, or null if it takes none of these";
/** A longer time is only for a card that takes no action, bonus action or reaction. */
const timeFits = (value: unknown) =>
  !has(value, "activationTime") || !isOneOf(ACTIONS, (value as { actionType?: unknown }).actionType);
const TIME_FITS = { path: ["activationTime"], error: "can only be used when actionType is null", ...always, ...complete };
const activation = { actionType: z.enum(ACTIONS, { error: NO_ACTION }).nullable(), activationTime: text.optional(), abilityKind: oneOf(KINDS).optional() };
const NEVER = "text that isn't blank, or null if they never come back";

const magicItem = z
  .strictObject({
    type: z.literal("magic-item"),
    ...everyCard,
    rolls: listOfRolls(bonusOnce(roll)),
    category: oneOf(CATEGORIES),
    rarity: oneOf(RARITIES),
    attunement: z.union([z.boolean(), z.string().trim().min(1, { error: ATTUNEMENT })], { error: ATTUNEMENT }),
    ...activation,
    baseWeapon: id.optional(),
    ammunition: yesNo.optional(),
    range: text.optional(),
    duration: text.optional(),
    charges: z
      .strictObject({ max: whole(1), regain: z.string({ error: NEVER }).trim().min(1, { error: NEVER }).nullable() })
      .optional(),
    singleUse: yesNo.optional(),
  })
  .refine(timeFits, TIME_FITS)
  .refine((item) => item?.category !== "weapon" || has(item, "baseWeapon") || item.ammunition === true, {
    path: ["baseWeapon"],
    error: "missing. Use a weapon card's ID, or set ammunition to true for magic ammunition",
    ...always,
    ...complete,
  })
  .refine((item) => !has(item, "baseWeapon") || !isOneOf(CATEGORIES, item.category) || item.category === "weapon", {
    path: ["baseWeapon"], error: "only an item of category weapon can have one", ...always, ...complete,
  })
  .refine((item) => item?.ammunition !== true || !isOneOf(CATEGORIES, item.category) || item.category === "weapon", {
    path: ["ammunition"], error: "can only be true for an item of category weapon", ...always, ...complete,
  })
  .refine((item) => item?.ammunition !== true || !has(item, "baseWeapon"), {
    path: ["ammunition"], error: "can't be true with baseWeapon. Keep one", ...always, ...complete,
  })
  .refine((item) => !has(item, "range") || !has(item, "baseWeapon"), {
    path: ["range"], error: "comes from the base weapon. Remove it", ...always, ...complete,
  })
  .refine((item) => item?.singleUse !== true || !has(item, "charges"), {
    path: ["singleUse"], error: "can't be true with charges. Keep one", ...always, ...complete,
  });

const NO_PREREQUISITE = `${TEXT}, or null if it has none`;
const feat = z
  .strictObject({
    type: z.literal("feat"),
    ...everyCard,
    rolls: listOfRolls(bonusOnce(featRoll)),
    category: oneOf(FEAT_CATEGORIES),
    prerequisite: z.string({ error: NO_PREREQUISITE }).trim().min(1, { error: NO_PREREQUISITE }).nullable(),
    ...activation,
    range: text.optional(),
    uses: text.optional(),
  })
  .refine(timeFits, TIME_FITS);

const NO_SUBCLASS = `${TEXT}, or null if it belongs to the class itself`;
const classFeature = z
  .strictObject({
    type: z.literal("class-feature"),
    ...everyCard,
    rolls: listOfRolls(bonusOnce(classRoll)),
    class: oneOf(CLASSES),
    subclass: z.string({ error: NO_SUBCLASS }).trim().min(1, { error: NO_SUBCLASS }).nullable(),
    level: whole(1, 20),
    ...activation,
    range: text.optional(),
    uses: text.optional(),
    scaling: text.optional(),
  })
  .refine(timeFits, TIME_FITS);

const card = z.discriminatedUnion("type", [
  withRules(z.strictObject({
    type: z.literal("weapon"),
    ...everyCard,
    typeLine: text,
    actionType: oneOf(ACTIONS),
    range,
    properties: list(oneOf(PROPERTIES)),
    altDamage: z.strictObject({ label: text, dice }).optional(),
    mastery: z.strictObject({ name: text, text }).optional(),
  }), CONDITION_RULES),
  withRules(z.strictObject({
    type: z.literal("spell"),
    ...everyCard,
    typeLine: text,
    level: whole(0, 9),
    school: oneOf(SCHOOLS),
    actionType: oneOf(ACTIONS).optional(),
    castingTime: text,
    range: text,
    area: text.optional(),
    duration: text,
    concentration: yesNo,
    ritual: yesNo,
    components: z.strictObject({
      v: yesNo,
      s: yesNo,
      m: z.string({ error: `${TEXT}, or null` }).trim().min(1, { error: `${TEXT}, or null` }).nullable(),
    }),
    scaling: text.optional(),
  }), CONDITION_RULES),
  withRules(magicItem, ABILITY_RULES),
  withRules(feat, ABILITY_RULES),
  withRules(classFeature, ABILITY_RULES),
]);

const modifier = whole(-5, 10).optional();
/** The levels that are accepted, added up, so that one wrong level neither hides a total over 20 nor is reported twice. */
const totalLevels = (levels: unknown) => typeof levels === "object" && levels !== null
  ? Object.values(levels).filter((level): level is number => Number.isSafeInteger(level) && level >= 1 && level <= 20)
    .reduce((sum, level) => sum + level, 0)
  : 0;
const character = z.strictObject({
  modifiers: z
    .strictObject({ STR: modifier, DEX: modifier, CON: modifier, INT: modifier, WIS: modifier, CHA: modifier })
    .optional(),
  proficiency: whole(2, 6).optional(),
  spellAbility: oneOf(ABILITIES).optional(),
  proficientWeapons: list(id).optional(),
  classLevels: z
    .strictObject(Object.fromEntries(CLASSES.map((name) => [name, whole(1, 20).optional()])) as Record<(typeof CLASSES)[number], z.ZodOptional<z.ZodInt>>)
    .refine((levels) => totalLevels(levels) <= 20, {
      error: (issue) => `adds up to ${totalLevels(issue.input)}, but a character has at most 20 levels`, ...always, ...complete,
    })
    .optional(),
});

const deck = z.strictObject({
  name: text,
  edition,
  fill: yesNo.default(false),
  back: oneOf(["rules", "art"]).default("rules"),
  backArt: picture,
  character: character.optional(),
  cards: list(z.strictObject({ id, qty: whole(1).default(1) })).min(1, { error: "a list with at least one card" }),
});

export type Roll = z.infer<typeof roll>;
export type FeatRoll = z.infer<typeof featRoll>;
type CardFile = z.infer<typeof card>;
export type Weapon = Extract<CardFile, { type: "weapon" }>;
export type Spell = Extract<CardFile, { type: "spell" }>;
/** `base` is the card of its `baseWeapon`. The loader adds it, and a file can't have it. */
export type MagicItem = Extract<CardFile, { type: "magic-item" }> & { base?: Weapon };
export type Feat = Extract<CardFile, { type: "feat" }>;
export type ClassFeature = Extract<CardFile, { type: "class-feature" }>;
export type Card = Weapon | Spell | MagicItem | Feat | ClassFeature;
export type Character = z.infer<typeof character>;
export type Deck = z.infer<typeof deck>;

/** `field` is a path such as `rolls[0].formula[1]`, or empty for the whole file. */
export type FieldProblem = { field: string; message: string };
export type Checked<T> = { value?: T; problems: FieldProblem[] };

/** The value as the user wrote it, shortened if it is long. */
export function show(value: unknown): string {
  if (Array.isArray(value)) return "a list";
  if (typeof value === "object" && value !== null) return "a group of fields";
  const written = JSON.stringify(value);
  return written.length > 60 ? `${written.slice(0, 57)}..."` : written;
}

const fieldPath = (path: PropertyKey[]) =>
  path.map((step, i) => (typeof step === "number" ? `[${step}]` : `${i > 0 ? "." : ""}${String(step)}`)).join("");

const refused = (value: unknown, accepted: string) =>
  value === undefined ? `missing. Use ${accepted}.` : `${show(value)} isn't accepted. Use ${accepted}.`;

function wording(issue: z.core.$ZodIssue): FieldProblem[] {
  const field = fieldPath(issue.path);
  if (issue.code === "unrecognized_keys") {
    return issue.keys.map((key) => ({ field: fieldPath([...issue.path, key]), message: "isn't part of the format." }));
  }
  if (issue.code === "custom" && issue.params?.complete) return [{ field, message: `${issue.message}.` }];
  if (issue.code === "invalid_union" && issue.discriminator !== undefined) {
    // The input here is the whole card or roll, not its type or kind.
    const value = (issue.input as Record<string, unknown>)[issue.discriminator];
    const options = (issue as { options?: string[] }).options ?? [];
    return [{ field, message: refused(value, choices(options)) }];
  }
  if (issue.code === "invalid_type" && issue.expected === "object") {
    return [{ field, message: refused(issue.input, "fields in { }") }];
  }
  return [{ field, message: refused(issue.input, issue.message) }];
}

function check<T>(schema: z.ZodType<T>, data: unknown): Checked<T> {
  const result = schema.safeParse(data, { reportInput: true });
  if (result.success) return { value: result.data, problems: [] };
  return { problems: result.error.issues.flatMap(wording) };
}

export const checkCard = (data: unknown): Checked<Card> => check(card, data);
export const checkDeck = (data: unknown) => check(deck, data);
