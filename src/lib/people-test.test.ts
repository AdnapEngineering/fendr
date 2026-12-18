import { describe, expect, it } from 'vitest';
import { cars } from '../../data/cars';
import { outcome, outcomeText, parseOutcomes, summary, testRound } from './people-test';
import { simulate } from './simulate';
import { favorites, guesses, results } from './taste';

const trucks = simulate(cars, 3, 20, car => (car.body === 'truck' ? 1 : 0));
const mixed = simulate(cars, 5, 20, () => 0.5);

describe('testRound', () => {
  it('mixes the suggestions with ten random cars, all unseen and each once', () => {
    expect(favorites(trucks).length).toBeGreaterThan(0);
    const round = testRound(cars, trucks, 1);
    const suggested = results(cars, trucks).flatMap(({ suggestions }) => suggestions);
    expect([...round.suggested].sort()).toEqual(suggested.map(({ car }) => car.id).sort());
    expect(round.random.size).toBe(10);
    const ids = round.cars.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(ids)).toEqual(new Set([...round.suggested, ...round.random]));
    for (const { car } of trucks) expect(ids).not.toContain(car.id);
  });

  it('uses the guess when there is no pattern', () => {
    expect(favorites(mixed)).toEqual([]);
    expect([...testRound(cars, mixed, 1).suggested]).toEqual(
      guesses(cars, mixed).map(({ car }) => car.id)
    );
  });

  it('is the same after a reload, and in another order for someone else', () => {
    expect(testRound(cars, trucks, 1)).toEqual(testRound(cars, trucks, 1));
    expect(testRound(cars, trucks, 2).cars).not.toEqual(testRound(cars, trucks, 1).cars);
  });

  it('draws the random cars evenly, suggestions included', () => {
    const unseen = cars.length - trucks.length;
    const rounds = Array.from({ length: 2000 }, (_, seed) => testRound(cars, trucks, seed * 7919));
    const both = rounds.map(
      ({ random, suggested }) => [...random].filter(id => suggested.has(id)).length
    );
    const expected = (10 * rounds[0]!.suggested.size) / unseen;
    expect(both.reduce((a, b) => a + b, 0) / rounds.length).toBeCloseTo(expected, 0);
  });

  it('is empty for someone who liked nothing', () => {
    const none = simulate(cars, 1, 20, () => 0);
    const round = testRound(cars, none, 1);
    expect(round.cars).toEqual([]);
    expect(outcome(none, round, [])).toEqual({
      kind: 'none',
      swipes: 20,
      suggestions: { liked: 0, of: 0 },
      random: { liked: 0, of: 0 },
    });
  });
});

describe('outcomes', () => {
  const round = {
    cars: [],
    suggested: new Set(['a', 'b', 'c']),
    random: new Set(['c', 'd']),
  };
  const ratings = [
    { car: 'a', liked: true },
    { car: 'b', liked: false },
    { car: 'c', liked: true },
    { car: 'd', liked: false },
  ];
  const one = outcome(trucks, round, ratings);

  it('count a car that was both suggested and random for both', () => {
    expect(one).toEqual({
      kind: 'body',
      swipes: 20,
      suggestions: { liked: 2, of: 3 },
      random: { liked: 1, of: 2 },
    });
  });

  it('can be read back from messages, even with a line wrapped', () => {
    const none = { ...one, kind: 'none' as const };
    const text = `Ana:\n${outcomeText(one)} https://x/s#abc\n\n> ${outcomeText(none).replace('and', '\n and')}`;
    expect(parseOutcomes(text)).toEqual([one, none]);
    expect(parseOutcomes('Fendr test: nothing here')).toEqual([]);
  });

  it('add up', () => {
    expect(summary([one, one, { ...one, kind: 'none' }])).toEqual({
      people: 3,
      kinds: { body: 2, trait: 0, price: 0, none: 1 },
      suggestions: { liked: 6, of: 9 },
      random: { liked: 3, of: 6 },
    });
  });
});
