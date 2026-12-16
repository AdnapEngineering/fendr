import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { cars } from '../data/cars.ts';
import { buildCatalog, type Car, type Photo } from '../src/lib/catalog.ts';

const ID = 'virtual:catalog';

/** The checked catalog, each car with the address of its photo. Throws if anything is wrong. */
export function loadCatalog(root: string): Car[] {
  const credits = JSON.parse(readFileSync(join(root, 'data/photos.json'), 'utf8')) as Record<
    string,
    Photo
  >;
  return buildCatalog(cars, credits).map(car => {
    const path = join(root, 'public/photos', `${car.id}.webp`);
    if (!existsSync(path)) throw new Error(`${car.id}: photo file is missing; run npm run photos`);
    // The hash changes the address when a photo is swapped, so no phone keeps showing the old one.
    const hash = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 8);
    return { ...car, photoUrl: `/photos/${car.id}.webp?v=${hash}` };
  });
}

/**
 * Serves the catalog as `virtual:catalog`. It is checked while building, so a bad car stops the
 * build, and the browser gets plain data without the checking code.
 */
export function catalogPlugin(): Plugin {
  let root = process.cwd();
  return {
    name: 'fendr-catalog',
    configResolved(config) {
      root = config.root;
    },
    resolveId: id => (id === ID ? `\0${ID}` : undefined),
    load: id =>
      id === `\0${ID}` ? `export default ${JSON.stringify(loadCatalog(root))}` : undefined,
  };
}
