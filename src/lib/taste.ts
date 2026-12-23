import type { BodyStyle, Car, Size, Trait } from './catalog';

export type TasteCar = Pick<
  Car,
  'id' | 'make' | 'model' | 'body' | 'size' | 'startsAt' | 'price' | 'fuels' | 'traits'
> & { typical?: true; suggestLast?: true };
export type Answer<T extends TasteCar = TasteCar> = { car: T; liked: boolean };

/** No result before this many swipes: ten show each body style once, and two start to narrow. */
const FIRST_RESULT = 12;
/** By now there is an answer, even if it is that no pattern shows. */
export const LAST_RESULT = 20;
/**
 * Most body styles a result can name, where all SUVs together can be one. More than this is liking
 * cars in general.
 */
export const MOST_STYLES = 3;
/** Swipes between one look at the results and the next. */
const MORE_SWIPES = 10;
/**
 * Cards that check what stood out, for someone with no clear pattern by the last result swipe. Half
 * are in what stood out and half are not. Six more is a small ask after twenty.
 */
export const CHECK_CARDS = 6;
const MOST_SUGGESTIONS = 10;
/** Suggestions each group gets if it has them. The deck holds this many back from a leading style. */
const LEAST_SUGGESTIONS = 2;
/** Fewer when no pattern shows, since they are only a guess: one row on a computer, two on a phone. */
const MOST_GUESSES = 4;
/** Puts a model still on sale ahead of a discontinued one that fits about as well. */
const DISCONTINUED = 0.04;
/** Puts a car marked `suggestLast` behind others that fit about as well, but never hides it. */
const SUGGEST_LAST = 0.08;

/**
 * Both measured on 1000 simulated people who like cars near one price: 67% of what they are shown is
 * near it, and 59% when only the price range counted, at half the weight.
 */
const PRICE_WEIGHT = 0.8;
/** How far apart two prices can be and still say much about each other: 0.15 is about 15%. */
const PRICE_REACH = 0.15;

/** The bars a pattern has to clear. Every number comes from simulated swipers. */
export type Rules = {
  /**
   * How much better "likes these styles more" must explain the swipes than "likes cars at random".
   * Checking after every swipe gives chance many tries, so the bar is high until the last one.
   * taste.test.ts holds them to the limits in PLAN.md. `clear` went from 5.3 to 5.5 on 2026-12-23,
   * when the looks were re-tagged, to keep random swipers who swipe on to 26 at 10%.
   */
  readonly clear: number;
  readonly clearAtLast: number;
  /**
   * Added to the bar for patterns that are not body styles. There are more traits and prices to
   * choose from, which gives chance more tries; taste.test.ts holds random swipers to the same limit.
   */
  readonly extra: Readonly<Record<Kind, number>>;
  /** What each group after the first costs a pattern: one more chance to fit noise. */
  readonly eachMore: number;
  /**
   * What it costs on top to name every SUV and other styles too. Measured on 400 simulated random
   * swipers who do the check: 10.5% get a result by 26 swipes without it, over the limit of 10%.
   */
  readonly suvsAndMore: number;
  /**
   * How much better what stood out must explain all 26 swipes, once its cards are in. Only one thing
   * is tested, and nothing else is looked for while its cards are dealt, so that chance gets no more
   * tries. Measured on 400 simulated random swipers who do the check: at most 9.8% get a result by
   * 26 swipes. taste.test.ts holds them to the same limit as everyone else.
   */
  readonly checkBar: number;
  /**
   * How much better a standout must explain the swipes than no preference. Far below the bar for a
   * result, because it is shown as a count of what they did and not as their taste.
   */
  readonly standsOut: number;
};

export const RULES: Rules = {
  clear: 5.5,
  clearAtLast: 4.6,
  extra: { body: 0, trait: 2.5, price: 2.5 },
  eachMore: 1.2,
  suvsAndMore: 0.5,
  checkBar: 5.5,
  standsOut: 1.5,
};

let rules = RULES;

/**
 * Runs `run` with some of the rules changed, then puts the real ones back. Only for the lab
 * (`npm run lab`), to try other bars without editing this file.
 */
export function withRules<T>(changes: Partial<Rules>, run: () => T): T {
  const before = rules;
  rules = { ...rules, ...changes };
  try {
    return run();
  } finally {
    rules = before;
  }
}

/** What a car has in common with others, and how much each part says about taste. */
function features(car: TasteCar): [name: string, weight: number][] {
  return [
    [`body ${car.body}`, 2],
    ...car.traits.map((trait): [string, number] => [`trait ${trait}`, 1]),
    ...car.fuels.map((fuel): [string, number] => [`fuel ${fuel}`, 0.4]),
    [`size ${car.size}`, 0.4],
  ];
}

/**
 * Scores how well a car fits the answers so far. Each feature counts by how much more often cars
 * with it were liked than cars without it, so liking everything favors nothing.
 */
export function scorer(answers: Answer[]): (car: TasteCar) => number {
  const likes = answers.filter(answer => answer.liked).length;
  const tally = new Map<string, { seen: number; liked: number }>();
  for (const { car, liked } of answers) {
    for (const [name] of features(car)) {
      const count = tally.get(name) ?? { seen: 0, liked: 0 };
      tally.set(name, { seen: count.seen + 1, liked: count.liked + Number(liked) });
    }
  }
  return car => {
    let total = 0;
    // Starts above zero so that a car with one trait, which happens to match, does not win on it.
    let weights = 2;
    const add = (seen: number, liked: number, weight: number) => {
      const others = (likes - liked + 1) / (answers.length - seen + 2.5);
      total += weight * ((liked + 2 * others) / (seen + 2) - others);
      weights += weight;
    };
    for (const [name, weight] of features(car)) {
      const { seen, liked } = tally.get(name) ?? { seen: 0, liked: 0 };
      add(seen, liked, weight);
    }
    // By the price itself and not its range: $44,000 is closer to $46,000 than to $31,000.
    let near = 0;
    let nearLiked = 0;
    for (const answer of answers) {
      const apart = Math.log(answer.car.startsAt / car.startsAt) / PRICE_REACH;
      const closeness = Math.exp(-(apart ** 2) / 2);
      near += closeness;
      nearLiked += answer.liked ? closeness : 0;
    }
    add(near, nearLiked, PRICE_WEIGHT);
    return total / weights;
  };
}

/** The scorer, with the cars to suggest last a little behind. Only for suggesting, not dealing. */
function ranker(answers: Answer[]): (car: TasteCar) => number {
  const score = scorer(answers);
  return car => score(car) - (car.suggestLast ? SUGGEST_LAST : 0);
}

/**
 * A kind of car someone can like: a body style, a trait such as "sporty", or a price range. A body
 * style can have a size, such as full-size trucks, which only a check of what stood out names.
 */
export type Group =
  | { kind: 'body'; value: BodyStyle; size?: Size }
  | { kind: 'trait'; value: Trait }
  | { kind: 'price'; value: TasteCar['price'] };
type Kind = Group['kind'];

/**
 * The kinds of pattern, in the order they are tried. Body style comes first, because the deck is
 * dealt by it and most people think in it. Traits and price are for tastes that cross body styles,
 * which people who tried Fendr often had.
 */
const KINDS: Kind[] = ['body', 'trait', 'price'];
/** Most groups a result can name, of each kind. More than this is liking cars in general. */
const MOST: Record<Kind, number> = { body: MOST_STYLES, trait: 2, price: 2 };

function groupsOf(car: TasteCar, kind: Kind): Group[] {
  if (kind === 'body') return [{ kind, value: car.body }];
  if (kind === 'trait') return car.traits.map(value => ({ kind, value }));
  return [{ kind, value: car.price }];
}

const sizeOf = (group: Group) => (group.kind === 'body' ? group.size : undefined);
export const sameGroup = (a: Group, b: Group): boolean =>
  a.kind === b.kind && a.value === b.value && sizeOf(a) === sizeOf(b);
export const inGroup = (car: TasteCar, group: Group): boolean =>
  group.kind === 'body' && group.size
    ? car.body === group.value && car.size === group.size
    : groupsOf(car, group.kind).some(own => sameGroup(own, group));
const inAny = (car: TasteCar, groups: Group[]) => groups.some(group => inGroup(car, group));

const isSuv = (body: BodyStyle) => body.endsWith('-suv');
export const isSuvStyle = (group: Group) => group.kind === 'body' && isSuv(group.value);

type Count = { group: Group; seen: number; liked: number };

function countGroups(answers: Answer[], kind: Kind): Count[] {
  const counts = new Map<string, Count>();
  for (const { car, liked } of answers) {
    for (const group of groupsOf(car, kind)) {
      const key = String(group.value);
      const count = counts.get(key) ?? { group, seen: 0, liked: 0 };
      counts.set(key, { group, seen: count.seen + 1, liked: count.liked + Number(liked) });
    }
  }
  // By share of likes, not by number, so a group with more cars in the deck gets no head start.
  const share = ({ seen, liked }: Count) => (liked + 0.35) / (seen + 1);
  return [...counts.values()].sort((a, b) => share(b) - share(a));
}

/** Log-likelihood of so many likes, if all of these cars were equally likely to be liked. */
function likelihood(liked: number, seen: number): number {
  const part = (n: number) => (n ? n * Math.log(n / seen) : 0);
  return part(liked) + part(seen - liked);
}

/**
 * The groups of one kind that best explain the answers, best first, and how much better they do it
 * than no preference at all. A car is in the pattern if it is in any of the groups.
 */
function leading(answers: Answer[], kind: Kind): { groups: Group[]; evidence: number } {
  const counts = countGroups(answers, kind);
  const liked = answers.filter(answer => answer.liked).length;
  const none = likelihood(liked, answers.length);
  let best = { groups: [] as Group[], evidence: 0 };
  const chosen: Group[] = [];
  for (const [index, count] of counts.slice(0, MOST[kind]).entries()) {
    // Two prices only if they are next to each other: "under $45k", never "cheap or dear".
    const first = chosen[0];
    if (first?.kind === 'price' && Math.abs(Number(count.group.value) - first.value) !== 1) break;
    chosen.push(count.group);
    const inside = answers.filter(({ car }) => inAny(car, chosen));
    const inLiked = inside.filter(answer => answer.liked).length;
    const outSeen = answers.length - inside.length;
    if (!count.liked || !outSeen) break;
    // Each extra group is another chance to fit noise, so it has to earn its place.
    const evidence =
      likelihood(inLiked, inside.length) +
      likelihood(liked - inLiked, outSeen) -
      none -
      index * rules.eachMore;
    if (evidence > best.evidence) best = { groups: [...chosen], evidence };
  }
  // Many people think of SUVs as one kind of car, so all of them together count as one choice and
  // not as three. Measured on 1000 simulated people who like any SUV: 94% get a result by 20 swipes,
  // up from 87%, and at most 9.3% of random swipers do, up from 9.1%. Other styles can join them, as
  // for someone who likes SUVs and sedans, up to as many choices as any result can name.
  const suvs = kind === 'body' ? counts.filter(({ group }) => isSuvStyle(group)) : [];
  if (suvs.length > 1) {
    const others = counts.filter(({ group }) => !isSuvStyle(group));
    for (let more = 0; more < MOST[kind] && more <= others.length; more++) {
      const some = [...suvs, ...others.slice(0, more)];
      const seen = some.reduce((sum, count) => sum + count.seen, 0);
      const inLiked = some.reduce((sum, count) => sum + count.liked, 0);
      const outSeen = answers.length - seen;
      if (!outSeen || inLiked / seen <= (liked - inLiked) / outSeen) break;
      const evidence =
        likelihood(inLiked, seen) +
        likelihood(liked - inLiked, outSeen) -
        none -
        (more && more * rules.eachMore + rules.suvsAndMore);
      if (evidence > best.evidence) best = { groups: some.map(({ group }) => group), evidence };
    }
  }
  return best;
}

export type Look = { trait: Trait; liked: number; seen: number };
/** Fewer cars than this with a look say too little about it. */
const ENOUGH_OF_A_LOOK = 3;

/**
 * How someone answered each look they saw enough of, the most liked first. `top` is the look they
 * liked most, if they liked at least three such cars, and more often than cars in general. It is for
 * fun and for insight: unlike a result, it makes no claim that chance couldn't explain it.
 */
export function looks(answers: Answer[]): { seen: Look[]; top: Trait | undefined } {
  const overall = answers.filter(({ liked }) => liked).length / answers.length;
  const seen = countGroups(answers, 'trait').flatMap(({ group, ...count }) =>
    group.kind === 'trait' && count.seen >= ENOUGH_OF_A_LOOK
      ? [{ trait: group.value, ...count }]
      : []
  );
  const top = seen.find(
    look => look.liked >= ENOUGH_OF_A_LOOK && look.liked / look.seen > overall
  )?.trait;
  return { seen, top };
}

/** Something a person liked more than the rest, without being sure that it is a pattern. */
export type Standout = {
  /**
   * A group, or every kind of SUV together, which is how many people think of them. Trucks of one
   * size count as a group here, because many truck buyers want one size, such as full-size.
   */
  group: Group | { kind: 'suv' };
  liked: number;
  seen: number;
};
const MOST_STANDOUTS = 2;

/**
 * What to say when no pattern is clear: up to two things they liked more than the rest. The second is
 * looked for among the cars that are not in the first, so that two separate tastes both show.
 */
export function standouts(answers: Answer[]): Standout[] {
  const count = (some: Answer[]) => ({
    seen: some.length,
    liked: some.filter(answer => answer.liked).length,
  });
  const share = ({ liked, seen }: { liked: number; seen: number }) => liked / seen;
  const truckSizes = new Set(
    answers.flatMap(({ car }) => (car.body === 'truck' ? [car.size] : []))
  );
  // Truck sizes last, so that a tie goes to "trucks": when every truck someone saw was full-size.
  const everyGroup: Standout['group'][] = [
    { kind: 'suv' },
    ...KINDS.flatMap(kind => countGroups(answers, kind).map(({ group }) => group)),
    ...[...truckSizes].map(size => ({ kind: 'body', value: 'truck', size }) as const),
  ];
  const found: Standout[] = [];
  let left = answers;
  while (found.length < MOST_STANDOUTS) {
    const all = count(left);
    let best: { group: Standout['group']; evidence: number } | undefined;
    for (const group of everyGroup) {
      const within = count(left.filter(({ car }) => inStandout(car, group)));
      const outside = { seen: all.seen - within.seen, liked: all.liked - within.liked };
      if (within.liked < 3 || !outside.seen || share(within) <= share(outside)) continue;
      const evidence =
        likelihood(within.liked, within.seen) +
        likelihood(outside.liked, outside.seen) -
        likelihood(all.liked, all.seen);
      if (evidence >= rules.standsOut && evidence > (best?.evidence ?? 0)) {
        best = { group, evidence };
      }
    }
    if (!best) break;
    const { group } = best;
    // Counted over every swipe, because that is what the sentence says.
    found.push({ group, ...count(answers.filter(({ car }) => inStandout(car, group))) });
    left = left.filter(({ car }) => !inStandout(car, group));
  }
  return found;
}

export const inStandout = (car: TasteCar, group: Standout['group']): boolean =>
  group.kind === 'suv' ? isSuv(car.body) : inGroup(car, group);

/**
 * What stood out in the first 20 swipes, when no pattern was clear by then, which the next cards
 * check. Undefined before 20 swipes, after a pattern, or if nothing stood out.
 */
export function checking(answers: Answer[]): Standout['group'] | undefined {
  if (answers.length < LAST_RESULT) return undefined;
  const first = answers.slice(0, LAST_RESULT);
  if (favorites(first).length) return undefined;
  return standouts(first)[0]?.group;
}

/** Whether there is something to check and its cards are still to come. */
export const canCheck = (answers: Answer[]): boolean =>
  answers.length < LAST_RESULT + CHECK_CARDS && checking(answers) !== undefined;

/** What the check found, once its cards are in: the group that stood out, or none. */
function checked(answers: Answer[], group: Standout['group']): Group[] {
  const some = answers.slice(0, LAST_RESULT + CHECK_CARDS);
  const liked = some.filter(answer => answer.liked).length;
  const within = some.filter(({ car }) => inStandout(car, group));
  const likedWithin = within.filter(answer => answer.liked).length;
  const outside = some.length - within.length;
  if (likedWithin < 3 || !outside) return [];
  if (likedWithin / within.length <= (liked - likedWithin) / outside) return [];
  const evidence =
    likelihood(likedWithin, within.length) +
    likelihood(liked - likedWithin, outside) -
    likelihood(liked, some.length);
  if (evidence < rules.checkBar) return [];
  if (group.kind !== 'suv') return [group];
  return countGroups(some, 'body')
    .map(count => count.group)
    .filter(isSuvStyle);
}

/** The body styles that best explain the answers, best first. The deck uses it. */
export function leadingStyles(answers: Answer[]): { styles: BodyStyle[]; evidence: number } {
  const { groups, evidence } = leading(answers, 'body');
  return { styles: groups.map(group => group.value as BodyStyle), evidence };
}

/**
 * How far the best pattern of this kind clears the bar, or nothing if it doesn't: it needs at least
 * three liked cars, and evidence that chance would rarely produce.
 */
function margin(answers: Answer[], kind: Kind): number | undefined {
  if (answers.length < FIRST_RESULT) return undefined;
  const { groups, evidence } = leading(answers, kind);
  const [top] = groups;
  if (!top) return undefined;
  const likedInTop = answers.filter(({ car, liked }) => liked && inGroup(car, top)).length;
  const bar = answers.length === LAST_RESULT ? rules.clearAtLast : rules.clear;
  // The extra bar decides whether a pattern counts, not which one wins, so that a strong trait
  // isn't beaten by a body style that only goes along with it.
  return likedInTop >= 3 && evidence >= bar + rules.extra[kind] ? evidence - bar : undefined;
}

/** The kind of pattern that clears its bar by the most, if any does. */
function clearest(answers: Answer[]): Kind | undefined {
  let best: { kind: Kind; by: number } | undefined;
  for (const kind of KINDS) {
    const by = margin(answers, kind);
    if (by !== undefined && (!best || by > best.by)) best = { kind, by };
  }
  return best?.kind;
}

/**
 * The groups someone likes, best first and all of one kind, or none if no pattern has shown yet.
 * The kind is the one that was clearest most recently, or what a check confirmed. Once a pattern
 * has shown, more swipes can change it but never take the results away.
 */
export function favorites(answers: Answer[]): Group[] {
  const check = answers.length > LAST_RESULT ? checking(answers) : undefined;
  for (let n = answers.length; n >= FIRST_RESULT; n--) {
    // While its cards are dealt, the check is the only test.
    const quiet = check && n > LAST_RESULT && n <= LAST_RESULT + CHECK_CARDS;
    const kind = quiet ? undefined : clearest(answers.slice(0, n));
    if (kind) return leading(answers, kind).groups;
    if (check && n === LAST_RESULT + CHECK_CARDS) {
      const found = checked(answers, check);
      if (found.length) return found;
    }
  }
  return [];
}

/**
 * The swipe the results come at, when it is known: 20 at first, and 26 while the six cards check what
 * stood out. Unknown after someone chose to keep swiping otherwise, since a pattern can end it early.
 */
export function resultsAt(
  answers: Answer[],
  resumedAt: number | null,
  { alwaysCheck = false } = {}
): number | undefined {
  const resumed = resumedAt ?? (alwaysCheck && checking(answers) ? LAST_RESULT : null);
  if (resumed === null) return LAST_RESULT;
  return resumed === LAST_RESULT && checking(answers) ? LAST_RESULT + CHECK_CARDS : undefined;
}

/**
 * Whether to stop and show the results now. The first time, that is as soon as they are clear, and
 * at 20 swipes at the latest. Someone who chose to keep swiping gets another 10, or fewer if there
 * was no pattern when they chose and one shows up. At 20 swipes with something to check, they get
 * the six cards that check it. Someone who can't choose, such as a tester, always gets those.
 */
export function resultsDue(
  answers: Answer[],
  resumedAt: number | null,
  { alwaysCheck = false } = {}
): boolean {
  const found = favorites(answers).length > 0;
  const resumed = resumedAt ?? (alwaysCheck && checking(answers) ? LAST_RESULT : null);
  if (resumed === null) return found || answers.length >= LAST_RESULT;
  const more = resumed === LAST_RESULT && checking(answers) ? CHECK_CARDS : MORE_SWIPES;
  if (answers.length >= resumed + more) return true;
  return found && answers.length > resumed && !favorites(answers.slice(0, resumed)).length;
}

export type Suggestion<T extends TasteCar> = {
  car: T;
  /** What it shares with a car they liked, and which one. Empty when nothing stands out. */
  traits: Trait[];
  like: T | undefined;
};
export type GroupResult<T extends TasteCar> = {
  group: Group;
  /** How many cars in the group they swiped on. */
  seen: number;
  suggestions: Suggestion<T>[];
  /** Every car in the group they liked, for counting. */
  liked: T[];
  /**
   * The liked cars to list under this group. A car in two groups, such as one both sporty and
   * sleek, is listed only under the first.
   */
  shown: T[];
};

/** The best unseen cars in each favorite group, with the ones already liked. */
export function results<T extends TasteCar>(cars: T[], answers: Answer<T>[]): GroupResult<T>[] {
  const groups = favorites(answers);
  const seen = new Set(answers.map(({ car }) => car.id));
  const liked = answers.filter(answer => answer.liked).map(({ car }) => car);
  const score = ranker(answers);
  /** The first favorite group a car is in, so each car shows once. */
  const home = (car: T) => groups.find(group => inGroup(car, group));
  const fits = cars
    .filter(car => home(car) && !seen.has(car.id))
    .sort((a, b) => score(b) - score(a));
  // Each group keeps its own best few, so a style with many cars can't crowd out one with few.
  const kept = groups.flatMap(group =>
    fits.filter(car => home(car) === group).slice(0, LEAST_SUGGESTIONS)
  );
  const rest = fits.filter(car => !kept.includes(car));
  const best = new Set([...kept, ...rest].slice(0, MOST_SUGGESTIONS));
  return groups.map(group => {
    const here = (car: T) => home(car) === group;
    return {
      group,
      seen: answers.filter(({ car }) => inGroup(car, group)).length,
      suggestions: fits
        .filter(car => best.has(car) && here(car))
        .map(car => ({ car, ...reason(car, liked) })),
      liked: liked.filter(car => inGroup(car, group)),
      shown: liked.filter(here),
    };
  });
}

/**
 * The unseen cars closest to what they liked, for when no pattern shows. None if they liked
 * nothing, because then there is nothing to be close to.
 */
export function guesses<T extends TasteCar>(cars: T[], answers: Answer<T>[]): Suggestion<T>[] {
  const seen = new Set(answers.map(({ car }) => car.id));
  const liked = answers.filter(answer => answer.liked).map(({ car }) => car);
  if (!liked.length) return [];
  const score = ranker(answers);
  return cars
    .filter(car => !seen.has(car.id))
    .sort((a, b) => score(b) - score(a))
    .slice(0, MOST_GUESSES)
    .map(car => ({ car, ...reason(car, liked) }));
}

/**
 * Every other model in a group, the closest to their taste first. Leaves out cars they have swiped
 * on, ones already suggested and ones in an earlier group, and prefers ones still sold when two fit
 * about as well.
 */
export function moreThatFit<T extends TasteCar & Pick<Car, 'lastYear'>>(
  models: T[],
  answers: Answer[],
  { group, suggestions }: Pick<GroupResult<TasteCar>, 'group' | 'suggestions'>,
  earlier: Group[] = []
): T[] {
  const gone = new Set([...answers, ...suggestions].map(({ car }) => car.id));
  const score = ranker(answers);
  return models
    .filter(model => inGroup(model, group) && !inAny(model, earlier) && !gone.has(model.id))
    .map(model => ({ model, score: score(model) - (model.lastYear === null ? 0 : DISCONTINUED) }))
    .sort((a, b) => b.score - a.score || a.model.id.localeCompare(b.model.id))
    .map(({ model }) => model);
}

/** The liked car with the most in common with this one, the same body style breaking ties. */
function reason<T extends TasteCar>(car: T, liked: T[]): Omit<Suggestion<T>, 'car'> {
  let best: Omit<Suggestion<T>, 'car'> = { traits: [], like: undefined };
  for (const like of liked) {
    const traits = car.traits.filter(trait => like.traits.includes(trait)).slice(0, 2);
    const closer = traits.length === best.traits.length && best.like?.body !== car.body;
    if (traits.length > best.traits.length || (traits.length && closer && like.body === car.body)) {
      best = { traits, like };
    }
  }
  return best;
}
