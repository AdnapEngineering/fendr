import { afterEach, describe, expect, it, vi } from 'vitest';
import { cars } from '../../data/cars';
import { models } from '../../data/models';
import { FILTER_NAMES, FILTERS, matching, readFilters, saveFilters } from './filters';
import { simulate } from './simulate';
import { results } from './taste';

const all = [...cars, ...models];
afterEach(() => vi.unstubAllGlobals());

describe('filters', () => {
  it('let every car through when none is chosen', () => {
    expect(matching(all, {})).toBe(all);
  });

  it('keep only the cars that fit all of them', () => {
    const some = matching(all, { price: 'to-45', seats: '7', fuel: 'hybrid', sold: 'now' });
    expect(some.length).toBeGreaterThan(0);
    for (const car of some) {
      expect(car.price).toBeLessThanOrEqual(2);
      expect(car.seats).toBeGreaterThanOrEqual(7);
      expect(car.fuels).toContain('hybrid');
      expect(car.lastYear).toBeNull();
    }
    expect(matching(all, { size: 'small' }).every(car => car.size === 'small')).toBe(true);
  });

  it('ask for two seats exactly, and for any other number at least', () => {
    const seatsOf = (value: string) =>
      new Set(matching(all, { seats: value }).map(({ seats }) => seats));
    expect(seatsOf('2')).toEqual(new Set([2]));
    for (const least of [4, 5, 6, 7, 8]) {
      expect(Math.min(...seatsOf(String(least)))).toBe(least);
    }
    // A truck with a front bench, which only the older question of five or more could find.
    const ids = matching(all, { seats: '6' }).map(({ id }) => id);
    expect(ids).toContain('ford-f-150');
    expect(ids).not.toContain('ford-maverick');
  });

  it('never have a choice that fits no car, or every car', () => {
    for (const name of FILTER_NAMES) {
      for (const { value } of FILTERS[name].options) {
        const { length } = matching(all, { [name]: value });
        expect(length, `${name} ${value}`).toBeGreaterThan(0);
        expect(length, `${name} ${value}`).toBeLessThan(all.length);
      }
    }
  });

  it('change what is suggested, but not the taste or the likes', () => {
    const answers = simulate(cars, 3, 20, car => (car.body === 'hatchback' ? 1 : 0));
    const before = results(cars, answers);
    expect(before.length).toBeGreaterThan(0);
    const after = results(matching(cars, { price: 'to-30' }), answers);
    const taste = (groups: typeof before) =>
      groups.map(({ group, seen, liked, shown }) => ({ group, seen, liked, shown }));
    expect(taste(after)).toEqual(taste(before));
    for (const { suggestions } of after) {
      for (const { car } of suggestions) expect(car.price).toBe(1);
    }
  });

  it('are remembered, and anything else in storage is ignored', () => {
    const saved = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    });
    expect(readFilters()).toEqual({});
    saveFilters({ seats: '5', fuel: 'electric' });
    expect(readFilters()).toEqual({ seats: '5', fuel: 'electric' });
    for (const odd of ['{', 'null', '[1]', '"to-30"', '{"price":"free","doors":"2"}']) {
      saved.set('fendr:filters', odd);
      expect(readFilters()).toEqual({});
    }
  });

  it('last while the page is open where storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
    expect(readFilters()).toEqual({});
    saveFilters({ size: 'small' });
    expect(readFilters()).toEqual({ size: 'small' });
  });
});
