import { randomFrom } from './random';
import { guesses, results, type Answer, type Group, type TasteCar } from './taste';

/** Random cars mixed in with the suggestions, to compare them with. */
const RANDOM_CARS = 10;

/** A round as it is saved, by car id, so that a new catalog or new scoring can't change it. */
export type TestRound = {
  /** The kind of pattern the results named, or "none" for "No clear pattern yet". */
  kind: Group['kind'] | 'none';
  /** How many swipes it took. */
  swipes: number;
  /** Every car to rate, shuffled, with nothing to say where each came from. */
  cars: string[];
  suggested: string[];
  random: string[];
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
): TestRound {
  const groups = results(cars, answers);
  const suggestions = groups.length
    ? groups.flatMap(group => group.suggestions)
    : guesses(cars, answers);
  const kind = groups[0]?.group.kind ?? 'none';
  const swipes = answers.length;
  if (!suggestions.length) return { kind, swipes, cars: [], suggested: [], random: [] };
  const next = randomFrom(seed);
  const shuffled = (list: T[]) =>
    list
      .map(car => ({ car, order: next() }))
      .sort((a, b) => a.order - b.order)
      .map(({ car }) => car);
  const seen = new Set(answers.map(({ car }) => car.id));
  const random = shuffled(cars.filter(car => !seen.has(car.id))).slice(0, RANDOM_CARS);
  const ids = (list: T[]) => list.map(car => car.id);
  const suggested = suggestions.map(({ car }) => car);
  return {
    kind,
    swipes,
    cars: ids(shuffled([...new Set([...suggested, ...random])])),
    suggested: ids(suggested),
    random: ids(random),
  };
}

/** A round from storage, or undefined if there is none that this version can use. */
export function parseRound(text: string | null): TestRound | undefined {
  try {
    const round = JSON.parse(text ?? 'null') as TestRound | null;
    const lists = [round?.cars, round?.suggested, round?.random];
    if (round && lists.every(Array.isArray) && round.kind && round.swipes) return round;
  } catch {
    // Not ours, or damaged.
  }
  return undefined;
}

type Score = { liked: number; of: number };
export type Outcome = Pick<TestRound, 'kind' | 'swipes'> & { suggestions: Score; random: Score };

/** How one person's test went. A car that left the catalog before it was rated doesn't count. */
export function outcome(
  { kind, swipes, suggested, random }: TestRound,
  ratings: { car: string; liked: boolean }[]
): Outcome {
  const answers = new Map(ratings.map(({ car, liked }) => [car, liked]));
  const score = (ids: string[]): Score => ({
    liked: ids.filter(id => answers.get(id)).length,
    of: ids.filter(id => answers.has(id)).length,
  });
  return { kind, swipes, suggestions: score(suggested), random: score(random) };
}

/** The outcome as one line that a person can read and parseOutcomes can read back. */
export const outcomeText = ({ kind, swipes, suggestions, random }: Outcome): string =>
  `Fendr test: result ${kind} after ${swipes} swipes, liked ${suggestions.liked} of ` +
  `${suggestions.of} suggestions and ${random.liked} of ${random.of} random cars.`;

// The link after it tells one person's answers from another's.
const LINE =
  /Fendr test: result (body|trait|price|none) after (\d+) swipes, liked (\d+) of (\d+) suggestions and (\d+) of (\d+) random cars\.(?: \S*#([\w-]+))?/g;

/**
 * Every outcome in some text, such as messages pasted into a file. One that is there twice, such as
 * in a message and a reply that quotes it, counts once. Also says how many could not be read.
 */
export function parseOutcomes(text: string): { outcomes: Outcome[]; unread: number } {
  // Mail programs wrap long lines, and start each line they quote with ">".
  const flat = text.replace(/^[>\s]+/gm, '').replace(/\s+/g, ' ');
  const found = [...flat.matchAll(LINE)];
  const once = new Map(found.map((match, i) => [match[7] ? match.slice(1).join() : i, match]));
  return {
    outcomes: [...once.values()].map(match => ({
      kind: match[1] as Outcome['kind'],
      swipes: Number(match[2]),
      suggestions: { liked: Number(match[3]), of: Number(match[4]) },
      random: { liked: Number(match[5]), of: Number(match[6]) },
    })),
    unread: flat.split('Fendr test:').length - 1 - found.length,
  };
}

/** The totals for some people: how many, and what they liked. */
export function totals(outcomes: Outcome[]): { people: number; suggestions: Score; random: Score } {
  const add = (scores: Score[]): Score => ({
    liked: scores.reduce((sum, score) => sum + score.liked, 0),
    of: scores.reduce((sum, score) => sum + score.of, 0),
  });
  return {
    people: outcomes.length,
    suggestions: add(outcomes.map(({ suggestions }) => suggestions)),
    random: add(outcomes.map(({ random }) => random)),
  };
}
