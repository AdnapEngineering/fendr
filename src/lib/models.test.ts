import { describe, expect, it } from 'vitest';
import { cars } from '../../data/cars';
import modelPrices from '../../data/model-prices.json';
import { models } from '../../data/models';
import nhtsa from '../../data/nhtsa.json';
import { BODY_STYLES, modelSchema } from './catalog';
import { moreThatFit, results, type Answer } from './taste';

type Entry = { from: number; to: number; models?: string[]; leftOut?: string };
const entries = Object.entries(nhtsa as Record<string, Record<string, Entry>>).flatMap(
  ([make, names]) => Object.entries(names).map(([name, entry]) => ({ make, name, ...entry }))
);
const name = (car: { make: string; model: string }) => `${car.make} ${car.model}`;
const all = [...cars, ...models];

/** Sold for a model year that NHTSA's list lacks. Car and Driver and Kelley Blue Book both have it. */
const MISSING_YEAR: Record<string, number> = { 'Audi Q8 e-tron': 2024 };

describe('the full model list', () => {
  it('describes every model fully', () => {
    for (const model of models) expect(() => modelSchema.parse(model), model.id).not.toThrow();
  });

  it('says where each starting price comes from', () => {
    expect(Object.keys(modelPrices).sort()).toEqual(models.map(({ id }) => id).sort());
    for (const url of Object.values(modelPrices)) expect(url).toMatch(/^https:\/\//);
  });

  it('has each model once, counting the deck', () => {
    expect(new Set(all.map(car => car.id)).size).toBe(all.length);
    expect(new Set(all.map(name)).size).toBe(all.length);
  });

  it('accounts for every model NHTSA lists: in the list, or left out with a reason', () => {
    const known = new Set(all.map(name));
    for (const entry of entries) {
      const label = `${entry.make} ${entry.name}`;
      if (!entry.models) expect(entry.leftOut, label).toMatch(/\w{4}/);
      for (const model of entry.models ?? [])
        expect(known, label).toContain(`${entry.make} ${model}`);
    }
  });

  it('has no model NHTSA does not know, and no later last year', () => {
    for (const model of models) {
      const sources = entries.filter(
        entry => entry.make === model.make && entry.models?.includes(model.model)
      );
      expect(sources.length, name(model)).toBeGreaterThan(0);
      const last = Math.max(...sources.map(source => source.to), MISSING_YEAR[name(model)] ?? 0);
      expect(model.lastYear ?? 2026, name(model)).toBeLessThanOrEqual(last);
    }
  });

  it('has several brands in every body style', () => {
    for (const body of BODY_STYLES) {
      const makes = new Set(all.filter(car => car.body === body).map(car => car.make));
      expect(makes.size, body).toBeGreaterThanOrEqual(7);
    }
  });
});

describe('moreThatFit', () => {
  const answer = (liked: boolean, list: typeof cars): Answer<(typeof cars)[number]>[] =>
    list.map(car => ({ car, liked }));
  const trucks = cars.filter(car => car.body === 'truck');
  const answers = [
    ...answer(false, cars.filter(car => car.body !== 'truck').slice(0, 9)),
    ...answer(false, trucks.slice(0, 1)),
    ...answer(true, trucks.slice(1, 5)),
  ];

  it('gives someone who likes trucks every truck they have not swiped on', () => {
    const [style] = results(cars, answers);
    const more = moreThatFit(all, answers, style!);
    const shown = [...style!.suggestions.map(({ car }) => car), ...style!.liked, ...more];
    const passed = trucks[0]!.id;
    expect(shown.map(car => car.id).sort()).toEqual(
      all
        .filter(car => car.body === 'truck' && car.id !== passed)
        .map(car => car.id)
        .sort()
    );
    expect(more.map(name)).toContain('GMC Canyon');
  });

  it('puts models like the ones they liked first', () => {
    const suvs = cars.filter(car => car.body === 'compact-suv');
    const electric = suvs.filter(car => car.fuels.includes('electric'));
    const taste = [
      ...answer(true, electric),
      ...answer(
        false,
        suvs.filter(c => !electric.includes(c))
      ),
    ];
    const more = moreThatFit(models, taste, {
      group: { kind: 'body', value: 'compact-suv' },
      suggestions: [],
    });
    const futuristic = (list: typeof more) =>
      list.filter(model => model.traits.includes('futuristic')).length / list.length;
    expect(futuristic(more.slice(0, 10))).toBeGreaterThan(2 * futuristic(more));
  });
});
