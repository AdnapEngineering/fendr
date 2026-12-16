import { describe, expect, it } from 'vitest';
import { cars } from '../../data/cars';
import { BODY_STYLES, FUELS, SIZES, TRAITS, type BodyStyle } from './catalog';
import { randomFrom } from './random';
import { simulate } from './simulate';
import {
  favoriteStyles,
  LAST_RESULT,
  leadingStyles,
  results,
  resultsDue,
  type Answer,
  type TasteCar,
} from './taste';

const DECKS = 200;
const decks = Array.from({ length: DECKS }, (_, i) => i);
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** A person who likes 90% of cars in one to three styles, and 10% of the rest. */
function fan(deck: number) {
  const random = randomFrom(deck * 13 + 1);
  const loves = BODY_STYLES.map(body => ({ body, order: random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, 1 + (deck % 3))
    .map(({ body }) => body);
  return { loves, chance: (car: TasteCar) => (loves.includes(car.body) ? 0.9 : 0.1) };
}
const share = (answers: Answer[], loves: BodyStyle[]) =>
  average(answers.map(({ car }) => Number(loves.includes(car.body))));

/** The swipe at which results first show, or undefined if none do by the last one. */
const resultAt = (answers: Answer[]) => {
  if (!favoriteStyles(answers).length) return undefined;
  for (let n = 1; n <= answers.length; n++) {
    if (favoriteStyles(answers.slice(0, n)).length) return n;
  }
  return undefined;
};

describe('a person with a taste', () => {
  const people = decks.map(deck => {
    const { loves, chance } = fan(deck);
    return { loves, answers: simulate(cars, deck * 977 + 3, LAST_RESULT, chance) };
  });

  it('sees more of their styles as they swipe', () => {
    const early = average(people.map(p => share(p.answers.slice(0, 10), p.loves)));
    const late = average(people.map(p => share(p.answers.slice(10), p.loves)));
    expect(late).toBeGreaterThan(early * 1.5);
  });

  it('gets results within 16 swipes half of the time, and the top style right', () => {
    const at = people.map(p => ({ ...p, n: resultAt(p.answers) })).filter(p => p.n);
    expect(at.filter(p => p.n! <= 16).length / DECKS).toBeGreaterThanOrEqual(0.5);
    const right = at.filter(p =>
      p.loves.includes(favoriteStyles(p.answers.slice(0, p.n!))[0] as BodyStyle)
    );
    expect(right.length / at.length).toBeGreaterThanOrEqual(0.95);
  });

  it('never gets results before 12 swipes', () => {
    expect(Math.min(...people.map(p => resultAt(p.answers) ?? 99))).toBeGreaterThanOrEqual(12);
  });

  it('still has unseen cars to be shown in the styles they like', () => {
    const found = people.filter(p => favoriteStyles(p.answers).length);
    for (const { answers } of found) {
      expect(results(cars, answers)[0]!.suggestions.length).toBeGreaterThanOrEqual(2);
    }
  });
});

it.each([0.2, 0.35, 0.5, 0.65])(
  'rarely finds a pattern in someone who likes cars at random, at a rate of %s',
  chance => {
    const people = Array.from({ length: 400 }, (_, i) => i);
    const fooled = people.filter(i =>
      resultAt(simulate(cars, i * 977 + 3, LAST_RESULT, () => chance))
    );
    expect(fooled.length / people.length).toBeLessThanOrEqual(0.1);
  }
);

describe('a catalog of 150 cars', () => {
  const random = randomFrom(42);
  const one = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]!;
  const many: TasteCar[] = Array.from({ length: 150 }, (_, i) => ({
    id: `car-${i}`,
    make: `Make ${i % 25}`,
    model: `Model ${i}`,
    body: BODY_STYLES[i % BODY_STYLES.length]!,
    size: one(SIZES),
    price: one([1, 2, 3, 4] as const),
    fuels: [one(FUELS)],
    traits: [...new Set([one(TRAITS), one(TRAITS), one(TRAITS)])],
  }));
  const people = decks.map(deck => {
    const { loves, chance } = fan(deck);
    const shuffled = (all: TasteCar[], seed: number, answers: Answer[]) => {
      const seen = new Set(answers.map(({ car }) => car.id));
      const left = all.filter(car => !seen.has(car.id));
      return left[Math.floor(randomFrom(seed + answers.length * 7919)() * left.length)];
    };
    return {
      loves,
      answers: simulate(many, deck * 977 + 3, 80, chance),
      random: simulate(many, deck * 977 + 3, 20, chance, shuffled),
    };
  });
  /** The share of suggestions in their styles. No result yet counts as none right. */
  const right = (answers: Answer[], loves: BodyStyle[]) => {
    const suggested = results(many, answers).flatMap(style => style.suggestions);
    return suggested.length
      ? share(
          suggested.map(({ car }) => ({ car, liked: true })),
          loves
        )
      : 0;
  };

  it('keeps narrowing while there are cars left in their styles', () => {
    // Someone who likes one style has seen most of its 15 cars by swipe 30, so it can't go on.
    const several = people.filter(p => p.loves.length > 1);
    const between = (from: number, to: number) =>
      average(several.map(p => share(p.answers.slice(from, to), p.loves)));
    expect(between(10, 20)).toBeGreaterThan(between(0, 10));
    expect(between(20, 30)).toBeGreaterThan(between(10, 20));
  });

  it('suggests better than a random deck, and no worse with more swipes', () => {
    const at = (n: number) => average(people.map(p => right(p.answers.slice(0, n), p.loves)));
    expect(at(20)).toBeGreaterThan(average(people.map(p => right(p.random, p.loves))));
    expect(at(40)).toBeGreaterThanOrEqual(at(20));
    expect(at(80)).toBeGreaterThanOrEqual(at(40));
  });
});

describe('results', () => {
  const car = (id: string) => cars.find(item => item.id === id)!;
  const answer = (liked: boolean, ...list: string[]) => list.map(id => ({ car: car(id), liked }));
  const trucks = answer(true, 'ford-f-150', 'ram-1500', 'toyota-tacoma', 'ford-maverick');
  const others = cars.filter(({ body }) => body !== 'truck').map(({ id }) => id);
  const likesTrucks = [...answer(false, ...others.slice(0, 9)), ...trucks];

  it('names the style, its liked cars and only unseen suggestions, with a reason', () => {
    const [style, ...rest] = results(cars, likesTrucks);
    expect(rest).toEqual([]);
    expect(style).toMatchObject({ body: 'truck', seen: 4, liked: trucks.map(t => t.car) });
    expect(style!.suggestions.map(s => s.car.id).sort()).toEqual([
      'chevrolet-silverado-1500',
      'tesla-cybertruck',
    ]);
    for (const { traits, like } of style!.suggestions) {
      for (const trait of traits) expect(like!.traits).toContain(trait);
    }
  });

  it('finds nothing in liking everything, passing on everything, or no swipes', () => {
    expect(favoriteStyles(answer(true, ...others.slice(0, 20)))).toEqual([]);
    expect(favoriteStyles(answer(false, ...others.slice(0, 20)))).toEqual([]);
    expect(leadingStyles([])).toEqual({ styles: [], evidence: 0 });
  });

  it('are due as soon as they are clear, and at 20 swipes at the latest', () => {
    expect(resultsDue(likesTrucks.slice(0, 11), null)).toBe(false);
    expect(resultsDue(likesTrucks, null)).toBe(true);
    expect(resultsDue(answer(false, ...others.slice(0, 19)), null)).toBe(false);
    expect(resultsDue(answer(false, ...others.slice(0, 20)), null)).toBe(true);
  });

  it('wait ten more swipes for someone who keeps going', () => {
    const more = (n: number) => [...likesTrucks, ...answer(false, ...others.slice(9, 9 + n))];
    expect(resultsDue(more(0), 13)).toBe(false);
    expect(resultsDue(more(9), 13)).toBe(false);
    expect(resultsDue(more(10), 13)).toBe(true);
  });

  it('come sooner if there was no pattern before and now there is', () => {
    const passes = answer(false, ...others.slice(0, 20));
    expect(resultsDue([...passes, ...trucks.slice(0, 2)], 20)).toBe(false);
    expect(resultsDue([...passes, ...trucks], 20)).toBe(true);
  });

  it('stay once found, even if later swipes muddy them', () => {
    const muddied = [...likesTrucks, ...answer(true, ...others.slice(9, 20))];
    expect(favoriteStyles(muddied).length).toBeGreaterThan(0);
  });
});
