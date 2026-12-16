import { expect, it } from 'vitest';
import { BODY_STYLES } from '../src/lib/catalog';
import { loadCatalog } from './catalog-plugin';

// Runs the real data/cars.ts through every check, so a bad car fails here before it fails a build.
const catalog = loadCatalog(process.cwd());

it('covers every body style', () => {
  expect(BODY_STYLES.filter(body => !catalog.some(car => car.body === body))).toEqual([]);
});

it('gives every car a versioned photo address and a credit', () => {
  for (const car of catalog) {
    expect(car.photoUrl).toMatch(/^\/photos\/[a-z0-9-]+\.webp\?v=[0-9a-f]{8}$/);
    expect(car.photo.author).not.toBe('');
  }
});
