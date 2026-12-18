import { afterEach, describe, expect, it, vi } from 'vitest';
import { cars } from '../../data/cars';
import { atPrices, PRICES, readPrices, savePrices, togglePrice } from './prices';
import { simulate } from './simulate';
import { results } from './taste';

afterEach(() => vi.unstubAllGlobals());

describe('prices', () => {
  it('are added and taken out, cheapest first', () => {
    expect(togglePrice([3], 1)).toEqual([1, 3]);
    expect(togglePrice([1, 3], 3)).toEqual([1]);
    expect(togglePrice([1], 1)).toEqual([]);
  });

  it('pick the cars at any of them, and every car when none is chosen', () => {
    expect(atPrices(cars, [])).toBe(cars);
    expect(atPrices(cars, PRICES)).toEqual(cars);
    const some = atPrices(cars, [1, 3]);
    expect(new Set(some.map(car => car.price))).toEqual(new Set([1, 3]));
  });

  it('change what is suggested, but not the taste or the likes', () => {
    const answers = simulate(cars, 3, 20, car => (car.body === 'hatchback' ? 1 : 0));
    const all = results(cars, answers);
    expect(all.length).toBeGreaterThan(0);
    const cheap = results(atPrices(cars, [1]), answers);
    const taste = (groups: typeof all) =>
      groups.map(({ group, seen, liked, shown }) => ({ group, seen, liked, shown }));
    expect(taste(cheap)).toEqual(taste(all));
    for (const { suggestions } of cheap) {
      for (const { car } of suggestions) expect(car.price).toBe(1);
    }
  });

  it('are remembered, and anything else in storage is ignored', () => {
    const saved = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    });
    expect(readPrices()).toEqual([]);
    savePrices([2, 4]);
    expect(readPrices()).toEqual([2, 4]);
    for (const odd of ['{', 'null', '{"a":1}', '["1",9]']) {
      saved.set('fendr:prices', odd);
      expect(readPrices()).toEqual([]);
    }
  });

  it('last while the page is open where storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
    expect(readPrices()).toEqual([]);
    savePrices([1]);
    expect(readPrices()).toEqual([1]);
  });
});
