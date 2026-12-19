import { expect, it } from 'vitest';
import { BODY_STYLES } from '../src/lib/catalog';
import { loadCatalog, withBackdrops } from './catalog-plugin';

// Runs the real data/cars.ts through every check, so a bad car fails here before it fails a build.
const catalog = loadCatalog(process.cwd());

it('covers every body style', () => {
  expect(BODY_STYLES.filter(body => !catalog.some(car => car.body === body))).toEqual([]);
});

/** Over $70k, but best sellers of their body style in 2025, or asked for. See PLAN.md. */
const DEAR = [
  'rivian-r1s',
  'tesla-model-s',
  'chevrolet-corvette',
  'porsche-911',
  'porsche-718-cayman',
  'bmw-8-series',
  'chevrolet-corvette-convertible',
  'porsche-911-cabriolet',
  'porsche-718-boxster',
  'bmw-8-series-convertible',
  'mercedes-benz-cle-cabriolet',
  'cadillac-escalade',
  'rivian-r1t',
];

it('leaves out cars that start over $70k, which few people here would buy, except the ones chosen', () => {
  const dear = catalog.filter(car => car.price === 4).map(car => car.id);
  expect(dear.sort()).toEqual([...DEAR].sort());
});

it('gives every car a versioned photo address and a credit', () => {
  for (const car of catalog) {
    expect(car.photoUrl).toMatch(/^\/photos\/[a-z0-9-]+\.avif\?v=[0-9a-f]{8}$/);
    expect(car.photo.author).not.toBe('');
  }
});

it('gives only the photos too wide for the card a small blurred backdrop', async () => {
  for (const { backdrop, photo, id } of await withBackdrops(process.cwd(), catalog)) {
    expect(!!backdrop, id).toBe(photo.width / photo.height > 12 / 7);
    expect(backdrop?.length ?? 0, id).toBeLessThan(600);
  }
});
