import { describe, expect, it } from 'vitest';
import { buildCatalog, type CarInput, type Photo } from './catalog';

const car: CarInput = {
  id: 'ford-bronco',
  make: 'Ford',
  model: 'Bronco',
  firstYear: 2021,
  lastYear: null,
  body: 'off-road-suv',
  size: 'midsize',
  seats: 5,
  fuels: ['gas'],
  startsAt: 35_000,
  price: 2,
  traits: ['boxy', 'rugged'],
  photoYear: 2023,
  photoFile: 'Bronco.jpg',
  photoAlt: 'Green Ford Bronco seen from the front left',
};
const photo: Photo = {
  file: 'Bronco.jpg',
  author: 'A. Photographer',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bronco.jpg',
  width: 1200,
  height: 800,
};
const build = (change: object, credit: object | undefined = photo) =>
  buildCatalog([{ ...car, ...change }], { 'ford-bronco': credit });

describe('buildCatalog', () => {
  it('joins a valid car to its photo credit', () => {
    expect(build({})).toEqual([{ ...car, photo }]);
  });

  it('rejects a car last sold before 2016', () => {
    expect(() => build({ firstYear: 2007, lastYear: 2015 })).toThrow(/Not sold new in the US/);
  });

  it('keeps an older design that was still sold in 2016', () => {
    expect(build({ firstYear: 2010, lastYear: 2016, photoYear: 2012 })).toHaveLength(1);
  });

  it('rejects years in the wrong order', () => {
    expect(() => build({ firstYear: 2021, lastYear: 2019 })).toThrow(/Ends before it starts/);
  });

  it.each([{ photoYear: 2019 }, { photoYear: 2025, lastYear: 2024 }])(
    'rejects a photo from another generation: %j',
    change => {
      expect(() => build(change)).toThrow(/another generation/);
    }
  );

  it('rejects a trait outside the fixed list', () => {
    expect(() => build({ traits: ['boxy', 'cool'] })).toThrow(/ford-bronco: traits\.1/);
  });

  it('rejects a repeated trait', () => {
    expect(() => build({ traits: ['boxy', 'boxy'] })).toThrow(/Traits repeat/);
  });

  it('rejects a car with no photo credit', () => {
    expect(() => buildCatalog([car], {})).toThrow(/photo credit is missing/);
  });

  it('rejects a credit with no author', () => {
    expect(() => build({}, { ...photo, author: '' })).toThrow(/photo credit is missing/);
  });

  it('rejects a credit left over from another photo', () => {
    expect(() => build({}, { ...photo, file: 'Old.jpg' })).toThrow(/different file/);
  });

  it('rejects two cars with one id', () => {
    expect(() => buildCatalog([car, car], { 'ford-bronco': photo })).toThrow(/used twice/);
  });

  it('lists every problem at once', () => {
    expect(() => build({ seats: 1, traits: ['cool'] }, undefined)).toThrow(/seats[\s\S]*traits/);
  });
});
