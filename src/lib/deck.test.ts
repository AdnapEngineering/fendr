import { describe, expect, it } from 'vitest';
import { cars } from '../../data/cars';
import { cardsAhead, nextCards } from './deck';
import { simulate } from './simulate';
import { CHECK_CARDS, checking, inStandout, LAST_RESULT, type Answer } from './taste';

const seeds = Array.from({ length: 50 }, (_, i) => i * 7919);
const styles = new Set(cars.map(car => car.body)).size;
const ids = (list: { id: string }[]) => list.map(car => car.id);
const half = () => 0.5;

describe('nextCards', () => {
  it('shows every car exactly once', () => {
    for (const seed of seeds.slice(0, 10)) {
      const shown = simulate(cars, seed, cars.length + 5, half).map(({ car }) => car.id);
      expect(shown).toHaveLength(cars.length);
      expect(new Set(shown).size).toBe(cars.length);
    }
  });

  it('shows every body style before repeating one', () => {
    for (const seed of seeds) {
      const first = simulate(cars, seed, styles, half);
      expect(new Set(first.map(({ car }) => car.body)).size).toBe(styles);
    }
  });

  it('starts each body style with a typical car, and not always the same one', () => {
    const firsts = new Map<string, Set<string>>();
    for (const seed of seeds) {
      for (const { car } of simulate(cars, seed, styles, half)) {
        expect(car.typical, car.id).toBe(true);
        firsts.set(car.body, (firsts.get(car.body) ?? new Set()).add(car.id));
      }
    }
    for (const [body, ids] of firsts) expect(ids.size, body).toBeGreaterThan(1);
  });

  it('never changes the card under the top one, whichever way the top one goes', () => {
    for (const seed of seeds.slice(0, 10)) {
      const answers = simulate(cars, seed, 40, car => (car.body === 'truck' ? 0.9 : 0.2));
      for (let n = 0; n < answers.length; n++) {
        const before = answers.slice(0, n);
        const [top, under] = nextCards(cars, seed, before);
        for (const liked of [true, false]) {
          expect(nextCards(cars, seed, [...before, { car: top!, liked }])[0]).toBe(under);
        }
      }
    }
  });

  it('keeps that promise for an undone car the deck would not have dealt', () => {
    const answers: Answer<(typeof cars)[number]>[] = [{ car: cars[3]!, liked: true }];
    const [top, under] = nextCards(cars, 5, answers, cars[7]);
    expect(top).toBe(cars[7]);
    expect(nextCards(cars, 5, [...answers, { car: cars[7]!, liked: true }])[0]).toBe(under);
  });

  it('rarely shows one make twice in a row', () => {
    const shares = seeds.map(seed => {
      const shown = simulate(cars, seed, 20, half);
      return shown.filter(({ car }, i) => car.make === shown[i - 1]?.car.make).length;
    });
    expect(shares.reduce((a, b) => a + b, 0) / seeds.length).toBeLessThan(1);
  });

  it('gives other cards for another seed', () => {
    const firsts = new Set(seeds.map(seed => nextCards(cars, seed, [])[0]!.id));
    expect(firsts.size).toBeGreaterThan(10);
  });

  it('checks what stood out with half its cards in it and half not', () => {
    const traits = ['sporty', 'rugged', 'practical', 'luxurious', 'sleek'] as const;
    const insides = seeds.flatMap((seed, i) => {
      const trait = traits[i % traits.length]!;
      const answers = simulate(cars, seed, LAST_RESULT + CHECK_CARDS, car =>
        car.traits.includes(trait) ? 0.75 : 0.2
      );
      const group = checking(answers);
      if (!group) return [];
      return [answers.slice(LAST_RESULT).filter(({ car }) => inStandout(car, group)).length];
    });
    expect(insides.length).toBeGreaterThan(10);
    expect(Math.max(...insides)).toBeLessThanOrEqual(CHECK_CARDS / 2);
    // Fewer only when the cars kept back for the results leave too few.
    expect(insides.filter(n => n === CHECK_CARDS / 2).length / insides.length).toBeGreaterThan(0.8);
  });

  it('copes with an empty catalog', () => {
    expect(nextCards([], 1, [])).toEqual([]);
    expect(cardsAhead([], 1, [], 5)).toEqual([]);
  });
});

describe('cardsAhead', () => {
  it('finds the third card, however the first is answered', () => {
    for (const seed of seeds.slice(0, 10)) {
      for (const n of [0, 5, 12, 25]) {
        const answers = simulate(cars, seed, n, half);
        const ahead = ids(cardsAhead(cars, seed, answers, 5));
        const [top, under] = nextCards(cars, seed, answers);
        for (const liked of [true, false]) {
          const third = nextCards(cars, seed, [...answers, { car: top!, liked }])[1];
          expect(ahead).toContain(third!.id);
        }
        expect(ahead).not.toContain(top!.id);
        expect(ahead).not.toContain(under!.id);
        expect(ahead.length).toBeLessThanOrEqual(5);
      }
    }
  });
});
