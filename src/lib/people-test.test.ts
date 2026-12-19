import { describe, expect, it } from 'vitest';
import { cars } from '../../data/cars';
import { outcome, outcomeText, parseOutcomes, parseRound, testRound, totals } from './people-test';
import { simulate } from './simulate';
import { favorites, guesses, results } from './taste';

const trucks = simulate(cars, 3, 20, car => (car.body === 'truck' ? 1 : 0));
const mixed = simulate(cars, 6, 20, () => 0.5);

describe('testRound', () => {
  it('mixes the suggestions with ten random cars, all unseen and each once', () => {
    expect(favorites(trucks).length).toBeGreaterThan(0);
    const round = testRound(cars, trucks, 1);
    const suggested = results(cars, trucks).flatMap(({ suggestions }) => suggestions);
    expect([...round.suggested].sort()).toEqual(suggested.map(({ car }) => car.id).sort());
    expect(round.random).toHaveLength(10);
    const ids = round.cars;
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
      ({ random, suggested }) => random.filter(id => suggested.includes(id)).length
    );
    const expected = (10 * rounds[0]!.suggested.length) / unseen;
    expect(both.reduce((a, b) => a + b, 0) / rounds.length).toBeCloseTo(expected, 0);
  });

  it('is empty for someone who liked nothing', () => {
    const none = simulate(cars, 1, 20, () => 0);
    const round = testRound(cars, none, 1);
    expect(round.cars).toEqual([]);
    expect(outcome(round, [])).toEqual({
      kind: 'none',
      swipes: 20,
      suggestions: { liked: 0, of: 0 },
      random: { liked: 0, of: 0 },
    });
  });
});

describe('outcomes', () => {
  const round = {
    kind: 'body' as const,
    swipes: 20,
    cars: ['a', 'b', 'c', 'd'],
    suggested: ['a', 'b', 'c'],
    random: ['c', 'd'],
  };
  const ratings = [
    { car: 'a', liked: true },
    { car: 'b', liked: false },
    { car: 'c', liked: true },
    { car: 'd', liked: false },
  ];
  const one = outcome(round, ratings);

  it('count a car that was both suggested and random for both', () => {
    expect(one).toEqual({
      kind: 'body',
      swipes: 20,
      suggestions: { liked: 2, of: 3 },
      random: { liked: 1, of: 2 },
    });
  });

  it('leave out a car that was never rated, because it left the catalog', () => {
    expect(outcome(round, ratings.slice(1)).suggestions).toEqual({ liked: 1, of: 2 });
  });

  const line = (from: typeof one, link: string) => `${outcomeText(from)} https://x/s#${link}`;
  const none = { ...one, kind: 'none' as const };

  it('can be read back from messages, even quoted and with lines wrapped', () => {
    const wrapped = line(none, 'b').replace('and', '\n> and').replace(' https', '\n> > https');
    expect(parseOutcomes(`Ana:\n${line(one, 'a')}\n\n> ${wrapped}`)).toEqual({
      outcomes: [one, none],
      unread: 0,
    });
  });

  it('count once when a reply quotes them, but twice from two people', () => {
    const twice = `${line(one, 'a')}\n> ${line(one, 'a').replace(/https.*/, '<$&>')}\n${line(one, 'c')}`;
    expect(parseOutcomes(twice).outcomes).toEqual([one, one]);
  });

  it('say when one could not be read', () => {
    expect(parseOutcomes(`Fendr test: cut off\n${line(one, 'a')}`)).toEqual({
      outcomes: [one],
      unread: 1,
    });
  });

  it('add up', () => {
    expect(totals([one, one, none])).toEqual({
      people: 3,
      suggestions: { liked: 6, of: 9 },
      random: { liked: 3, of: 6 },
    });
  });

  it('come from a round that survives being saved, and nothing else does', () => {
    expect(parseRound(JSON.stringify(round))).toEqual(round);
    for (const text of [null, '', '{}', '[]', '{"cars":[]}']) {
      expect(parseRound(text)).toBeUndefined();
    }
  });
});
