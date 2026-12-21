import type { BodyStyle } from './catalog';
import { randomFrom } from './random';
import {
  CHECK_CARDS,
  checking,
  favorites,
  inStandout,
  LAST_RESULT,
  leadingStyles,
  scorer,
  standouts,
  type Answer,
  type Standout,
  type TasteCar,
} from './taste';

/** Unseen cars of each leading style to keep for the results, so swiping can't use them all up. */
const HELD_BACK = 2;
/**
 * How strongly a car that fits the answers so far is preferred over others of its body style, so
 * that someone whose taste is a look, such as sporty, sees more of it. At 0 all are equally likely.
 * Measured on 1000 simulated fans of one trait: at 8, cars with it are 47% of swipes 11-20, and 40%
 * at 0, with no more results for people who swipe at random.
 */
const LEAN = 8;

/** A random number from a gamma distribution, by Marsaglia and Tsang's method. */
function gamma(random: () => number, shape: number): number {
  if (shape < 1) return gamma(random, shape + 1) * Math.pow(random() || 1e-9, 1 / shape);
  const d = shape - 1 / 3;
  for (;;) {
    const x = Math.sqrt(-2 * Math.log(random() || 1e-9)) * Math.cos(2 * Math.PI * random());
    const v = (1 + x / Math.sqrt(9 * d)) ** 3;
    if (v > 0 && Math.log(random() || 1e-9) < 0.5 * x * x + d - d * v + d * Math.log(v))
      return d * v;
  }
}

/** A guess at how often a style is liked: near its record when it has one, anywhere when not. */
function guess(random: () => number, likes: number, passes: number): number {
  const up = gamma(random, likes);
  return up / (up + gamma(random, passes));
}

/**
 * Picks the next card. Every body style gets one card first, a typical one, so
 * that the answer is about the style and not about an odd car. After that, styles with more likes come
 * up more often, but by chance, so the others still appear and one pass never rules a style out.
 * Within a style, cars that fit better come up more often, by chance too.
 */
function pick<T extends TasteCar>(
  cars: T[],
  seed: number,
  answers: Answer[],
  gone: T[]
): T | undefined {
  const random = randomFrom(seed + gone.length * 7919);
  const used = new Set(gone.map(car => car.id));
  const left = cars.filter(car => !used.has(car.id));
  const dealt = new Set(gone.map(car => car.body));
  const lastMake = gone.at(-1)?.make;
  const any = (from: T[], weight: (car: T) => number = () => 1): T | undefined => {
    const others = from.filter(car => car.make !== lastMake);
    const choices = (others.length ? others : from).map(car => ({ car, weight: weight(car) }));
    let at = random() * choices.reduce((total, choice) => total + choice.weight, 0);
    return (choices.find(choice => (at -= choice.weight) < 0) ?? choices.at(-1))?.car;
  };
  if (gone.length >= LAST_RESULT && gone.length < LAST_RESULT + CHECK_CARDS) {
    const card = checkCard(left, answers, gone, any);
    if (card) return card;
  }

  const byStyle = new Map<BodyStyle, T[]>();
  for (const car of left) byStyle.set(car.body, [...(byStyle.get(car.body) ?? []), car]);

  const fresh = [...byStyle.keys()].filter(body => !dealt.has(body));
  if (fresh.length) {
    const body = fresh[Math.floor(random() * fresh.length)];
    const pile = byStyle.get(body!)!;
    const typical = pile.filter(car => car.typical);
    return any(typical.length ? typical : pile);
  }

  const leading = new Set(leadingStyles(answers).styles);
  const open = [...byStyle].filter(([body, pile]) => !leading.has(body) || pile.length > HELD_BACK);
  const score = scorer(answers);
  let best: { pile: T[]; chance: number } | undefined;
  for (const [body, pile] of open.length ? open : [...byStyle]) {
    const own = answers.filter(({ car }) => car.body === body);
    const likes = own.filter(({ liked }) => liked).length;
    // What the liked traits say about this style's cars, for styles with few cards so far.
    const hint = pile.reduce((total, car) => total + score(car), 0) / pile.length;
    const chance = guess(random, 0.5 + likes + Math.max(0, hint), 0.9 + own.length - likes);
    if (!best || chance > best.chance) best = { pile, chance };
  }
  return best && any(best.pile, car => Math.exp(LEAN * score(car)));
}

/**
 * One of the cards that check what stood out, after the last result swipe with no clear pattern:
 * one in it, then one not, until half are each. The first is chosen before the 20th answer is in,
 * like every card under the top one, so it goes by what stood out in the first 19.
 */
function checkCard<T extends TasteCar>(
  left: T[],
  answers: Answer[],
  gone: T[],
  any: (from: T[]) => T | undefined
): T | undefined {
  const group: Standout['group'] | undefined =
    answers.length >= LAST_RESULT
      ? checking(answers)
      : favorites(answers).length
        ? undefined
        : standouts(answers)[0]?.group;
  if (!group) return undefined;
  const dealt = gone.slice(LAST_RESULT);
  const within = dealt.filter(car => inStandout(car, group)).length;
  // The best few in it stay for the results, as for a leading style.
  const score = scorer(answers);
  const inside = left
    .filter(car => inStandout(car, group))
    .sort((a, b) => score(b) - score(a))
    .slice(HELD_BACK);
  const outside = left.filter(car => !inStandout(car, group));
  const wantInside = within < CHECK_CARDS / 2 && within <= dealt.length - within;
  return any(wantInside && inside.length ? inside : outside);
}

/**
 * The car on top and the one under it. The one under is already on screen, so it is chosen before
 * the top one is answered and never changes. The same seed and answers always give the same cards,
 * so a reload or an undo brings back the ones that were there.
 */
export function nextCards<T extends TasteCar>(
  cars: T[],
  seed: number,
  answers: Answer<T>[],
  /** A car that has to be on top, such as one just undone. */
  first?: T
): T[] {
  const gone = answers.map(({ car }) => car);
  const top = first ?? pick(cars, seed, answers.slice(0, -1), gone);
  if (!top) return [];
  const under = pick(cars, seed, answers, [...gone, top]);
  return under ? [top, under] : [top];
}

/** The cars that could come after those two, soonest first, however each one is answered. */
export function cardsAhead<T extends TasteCar>(
  cars: T[],
  seed: number,
  answers: Answer<T>[],
  count: number,
  first?: T
): T[] {
  const found = new Set<T>();
  let futures = [answers];
  for (let depth = 0; depth < count && found.size < count; depth++) {
    futures = futures.flatMap(future => {
      const [top, under] = nextCards(cars, seed, future, depth ? undefined : first);
      if (!top || !under) return [];
      return [true, false].map(liked => {
        const after = [...future, { car: top, liked }];
        const card = nextCards(cars, seed, after)[1];
        if (card && found.size < count) found.add(card);
        return after;
      });
    });
  }
  return [...found];
}
