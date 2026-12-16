import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import type { Plugin } from 'vite';
import { carNumbers } from '../data/car-numbers.ts';
import { cars } from '../data/cars.ts';
import { buildCatalog, type Car, type Photo } from '../src/lib/catalog.ts';

const ID = 'virtual:catalog';
/** The shape of the space for a photo at its tallest: aspect-[12/7] in CarCard. */
const PHOTO_SPACE = 12 / 7;

/** The checked catalog, each car with the address of its photo. Throws if anything is wrong. */
export function loadCatalog(root: string): Car[] {
  const credits = JSON.parse(readFileSync(join(root, 'data/photos.json'), 'utf8')) as Record<
    string,
    Photo
  >;
  return buildCatalog(cars, credits).map(car => {
    const path = join(root, 'public/photos', `${car.id}.avif`);
    if (!existsSync(path)) throw new Error(`${car.id}: photo file is missing; run npm run photos`);
    // The hash changes the address when a photo is swapped, so no phone keeps showing the old one.
    const hash = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 8);
    const number = carNumbers[car.id];
    if (!number) throw new Error(`${car.id}: give it the next number in data/car-numbers.ts`);
    return { ...car, number, photoUrl: `/photos/${car.id}.avif?v=${hash}` };
  });
}

/**
 * Adds what fills the strips beside a wide photo. It is a few pixels that the browser stretches
 * smoothly, because blurring the real photo while swiping is slow on an iPhone.
 */
export async function withBackdrops(root: string, cars: Car[]): Promise<Car[]> {
  return Promise.all(
    cars.map(async car => {
      if (car.photo.width / car.photo.height <= PHOTO_SPACE) return car;
      const image = await sharp(join(root, 'public/photos', `${car.id}.avif`))
        .resize(24, 14, { fit: 'cover' })
        .blur(1)
        .webp({ quality: 60 })
        .toBuffer();
      return { ...car, backdrop: `data:image/webp;base64,${image.toString('base64')}` };
    })
  );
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
    load: async id =>
      id === `\0${ID}`
        ? `export default ${JSON.stringify(await withBackdrops(root, loadCatalog(root)))}`
        : undefined,
  };
}
