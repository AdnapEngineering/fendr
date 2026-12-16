import type { BodyStyle, Car, Trait } from './catalog';

export type TasteCar = Pick<
  Car,
  'id' | 'make' | 'model' | 'body' | 'size' | 'price' | 'fuels' | 'traits'
> & { typical?: true };
export type Answer<T extends TasteCar = TasteCar> = { car: T; liked: boolean };

/** No result before this many swipes: ten show each body style once, and two start to narrow. */
const FIRST_RESULT = 12;
/** By now there is an answer, even if it is that no pattern shows. */
export const LAST_RESULT = 20;
/** Most body styles a result can name. More than this is liking cars in general. */
const MOST_STYLES = 3;
/** Swipes between one look at the results and the next. */
const MORE_SWIPES = 10;
const MOST_SUGGESTIONS = 10;
/** Puts a model still on sale ahead of a discontinued one that fits about as well. */
const DISCONTINUED = 0.04;

/**
 * How much better "likes these styles more" must explain the swipes than "likes cars at random".
 * Checking after every swipe gives chance many tries, so the bar is high until the last one. The
 * numbers come from simulated swipers; taste.test.ts holds them to the limits in PLAN.md.
 */
const CLEAR = 5.3;
const CLEAR_AT_LAST = 4.6;

/** What a car has in common with others, and how much each part says about taste. */
function features(car: TasteCar): [name: string, weight: number][] {
  return [
    [`body ${car.body}`, 2],
    ...car.traits.map((trait): [string, number] => [`trait ${trait}`, 1]),
    ...car.fuels.map((fuel): [string, number] => [`fuel ${fuel}`, 0.4]),
    [`price ${car.price}`, 0.4],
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
    for (const [name, weight] of features(car)) {
      const { seen, liked } = tally.get(name) ?? { seen: 0, liked: 0 };
      const others = (likes - liked + 1) / (answers.length - seen + 2.5);
      total += weight * ((liked + 2 * others) / (seen + 2) - others);
      weights += weight;
    }
    return total / weights;
  };
}

type Count = { body: BodyStyle; seen: number; liked: number };

function countStyles(answers: Answer[]): Count[] {
  const counts = new Map<BodyStyle, Count>();
  for (const { car, liked } of answers) {
    const count = counts.get(car.body) ?? { body: car.body, seen: 0, liked: 0 };
    counts.set(car.body, {
      body: car.body,
      seen: count.seen + 1,
      liked: count.liked + Number(liked),
    });
  }
  // By share of likes, not by number, so a style with more cars in the deck gets no head start.
  const share = ({ seen, liked }: Count) => (liked + 0.35) / (seen + 1);
  return [...counts.values()].sort((a, b) => share(b) - share(a));
}

/** Log-likelihood of so many likes, if all of these cars were equally likely to be liked. */
function likelihood(liked: number, seen: number): number {
  const part = (n: number) => (n ? n * Math.log(n / seen) : 0);
  return part(liked) + part(seen - liked);
}

/**
 * The one to three body styles that best explain the answers, best first, and how much better they
 * do it than no preference at all.
 */
export function leadingStyles(answers: Answer[]): { styles: BodyStyle[]; evidence: number } {
  const counts = countStyles(answers);
  const liked = answers.filter(answer => answer.liked).length;
  const none = likelihood(liked, answers.length);
  let best = { styles: [] as BodyStyle[], evidence: 0 };
  let inSeen = 0;
  let inLiked = 0;
  for (const [index, count] of counts.slice(0, MOST_STYLES).entries()) {
    inSeen += count.seen;
    inLiked += count.liked;
    const outSeen = answers.length - inSeen;
    if (!count.liked || !outSeen) break;
    // Each extra style is another chance to fit noise, so it has to earn its place.
    const evidence =
      likelihood(inLiked, inSeen) + likelihood(liked - inLiked, outSeen) - none - index * 1.2;
    if (evidence > best.evidence) {
      best = { styles: counts.slice(0, index + 1).map(({ body }) => body), evidence };
    }
  }
  return best;
}

/** Whether a preference shows that chance would rarely produce. */
function isClear(answers: Answer[]): boolean {
  if (answers.length < FIRST_RESULT) return false;
  const { styles, evidence } = leadingStyles(answers);
  const top = answers.filter(({ car, liked }) => liked && car.body === styles[0]).length;
  return top >= 3 && evidence >= (answers.length === LAST_RESULT ? CLEAR_AT_LAST : CLEAR);
}

/**
 * The body styles someone likes, best first, or none if no pattern has shown yet. Once one has, more
 * swipes can change the styles but never take the results away.
 */
export function favoriteStyles(answers: Answer[]): BodyStyle[] {
  const shown = answers.some((_, index) => isClear(answers.slice(0, index + 1)));
  return shown ? leadingStyles(answers).styles : [];
}

/**
 * Whether to stop and show the results now. The first time, that is as soon as they are clear, and
 * at 20 swipes at the latest. Someone who chose to keep swiping gets another 10, or fewer if there
 * was no pattern when they chose and one shows up.
 */
export function resultsDue(answers: Answer[], resumedAt: number | null): boolean {
  const found = favoriteStyles(answers).length > 0;
  if (resumedAt === null) return found || answers.length >= LAST_RESULT;
  if (answers.length >= resumedAt + MORE_SWIPES) return true;
  return found && answers.length > resumedAt && !favoriteStyles(answers.slice(0, resumedAt)).length;
}

export type Suggestion<T extends TasteCar> = {
  car: T;
  /** What it shares with a car they liked, and which one. Empty when nothing stands out. */
  traits: Trait[];
  like: T | undefined;
};
export type StyleResult<T extends TasteCar> = {
  body: BodyStyle;
  seen: number;
  suggestions: Suggestion<T>[];
  liked: T[];
};

/** The best unseen cars in each favorite style, with the ones already liked. */
export function results<T extends TasteCar>(cars: T[], answers: Answer<T>[]): StyleResult<T>[] {
  const styles = favoriteStyles(answers);
  const seen = new Set(answers.map(({ car }) => car.id));
  const liked = answers.filter(answer => answer.liked).map(({ car }) => car);
  const score = scorer(answers);
  const best = cars
    .filter(car => styles.includes(car.body) && !seen.has(car.id))
    .sort((a, b) => score(b) - score(a))
    .slice(0, MOST_SUGGESTIONS);
  return styles.map(body => ({
    body,
    seen: answers.filter(({ car }) => car.body === body).length,
    suggestions: best.filter(car => car.body === body).map(car => ({ car, ...reason(car, liked) })),
    liked: liked.filter(car => car.body === body),
  }));
}

/**
 * Every other model in a style, the closest to their taste first. Leaves out cars they have swiped
 * on and ones already suggested, and prefers ones still sold when two fit about as well.
 */
export function moreThatFit<T extends TasteCar & Pick<Car, 'lastYear'>>(
  models: T[],
  answers: Answer[],
  { body, suggestions }: Pick<StyleResult<TasteCar>, 'body' | 'suggestions'>
): T[] {
  const gone = new Set([...answers, ...suggestions].map(({ car }) => car.id));
  const score = scorer(answers);
  return models
    .filter(model => model.body === body && !gone.has(model.id))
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
