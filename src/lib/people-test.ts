import { randomFrom } from './random';
import { favorites, guesses, results, type Answer, type Group, type TasteCar } from './taste';

/** Random cars mixed in with the suggestions, to compare them with. */
const RANDOM_CARS = 10;

export type TestRound<T extends TasteCar = TasteCar> = {
  /** Every car to rate, shuffled, with nothing to say where each came from. */
  cars: T[];
  suggested: Set<string>;
  random: Set<string>;
};

/**
 * The second round of the test with people: what Fendr would suggest, mixed with random cars. The
 * random ones come from every unseen car, suggestions included, because leaving those out would
 * make chance look worse than it is. A car in both counts for both. The same seed and answers
 * always give the same round. Empty for someone who liked nothing, who gets no suggestions.
 */
export function testRound<T extends TasteCar>(
  cars: T[],
  answers: Answer<T>[],
  seed: number
): TestRound<T> {
  const groups = results(cars, answers);
  const suggestions = groups.length
    ? groups.flatMap(group => group.suggestions)
    : guesses(cars, answers);
  if (!suggestions.length) return { cars: [], suggested: new Set(), random: new Set() };
  const next = randomFrom(seed);
  const shuffled = (list: T[]) =>
    list
      .map(car => ({ car, order: next() }))
      .sort((a, b) => a.order - b.order)
      .map(({ car }) => car);
  const seen = new Set(answers.map(({ car }) => car.id));
  const random = shuffled(cars.filter(car => !seen.has(car.id))).slice(0, RANDOM_CARS);
  return {
    cars: shuffled([...new Set([...suggestions.map(({ car }) => car), ...random])]),
    suggested: new Set(suggestions.map(({ car }) => car.id)),
    random: new Set(random.map(car => car.id)),
  };
}

type Score = { liked: number; of: number };
export type Outcome = {
  /** The kind of pattern the results named, or "none" for "No clear pattern yet". */
  kind: Group['kind'] | 'none';
  /** How many swipes it took. */
  swipes: number;
  suggestions: Score;
  random: Score;
};

/** How one person's test went, once every car in the round is rated. */
export function outcome(
  answers: Answer[],
  { suggested, random }: TestRound,
  ratings: { car: string; liked: boolean }[]
): Outcome {
  const liked = new Set(ratings.filter(rating => rating.liked).map(({ car }) => car));
  const score = (ids: Set<string>): Score => ({
    liked: [...ids].filter(id => liked.has(id)).length,
    of: ids.size,
  });
  return {
    kind: favorites(answers)[0]?.kind ?? 'none',
    swipes: answers.length,
    suggestions: score(suggested),
    random: score(random),
  };
}

/** The outcome as one line that a person can read and parseOutcomes can read back. */
export const outcomeText = ({ kind, swipes, suggestions, random }: Outcome): string =>
  `Fendr test: result ${kind} after ${swipes} swipes, liked ${suggestions.liked} of ` +
  `${suggestions.of} suggestions and ${random.liked} of ${random.of} random cars.`;

const LINE =
  /Fendr test: result (body|trait|price|none) after (\d+) swipes, liked (\d+) of (\d+) suggestions and (\d+) of (\d+) random cars\./g;

/** Every outcome in some text, such as messages pasted into a file. */
export const parseOutcomes = (text: string): Outcome[] =>
  // Messages can wrap a long line.
  [...text.replace(/\s+/g, ' ').matchAll(LINE)].map(([, kind, ...numbers]) => {
    const [swipes, liked, of, randomLiked, randomOf] = numbers.map(Number) as [
      number,
      number,
      number,
      number,
      number,
    ];
    return {
      kind: kind as Outcome['kind'],
      swipes,
      suggestions: { liked, of },
      random: { liked: randomLiked, of: randomOf },
    };
  });

/** The totals PLAN.md has limits for. */
export function summary(outcomes: Outcome[]): {
  people: number;
  kinds: Record<Outcome['kind'], number>;
  suggestions: Score;
  random: Score;
} {
  const kinds = { body: 0, trait: 0, price: 0, none: 0 };
  const suggestions = { liked: 0, of: 0 };
  const random = { liked: 0, of: 0 };
  for (const each of outcomes) {
    kinds[each.kind]++;
    suggestions.liked += each.suggestions.liked;
    suggestions.of += each.suggestions.of;
    random.liked += each.random.liked;
    random.of += each.random.of;
  }
  return { people: outcomes.length, kinds, suggestions, random };
}
