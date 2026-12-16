import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cars } from '../data/cars';
import type { Photo } from '../src/lib/catalog';
import { buildPhotos } from './photos';

// Run by hand after changing a photo. The photos and their credits are committed, so builds
// never depend on Wikimedia being up.
const CREDITS = 'data/photos.json';
const existing = existsSync(CREDITS)
  ? (JSON.parse(readFileSync(CREDITS, 'utf8')) as Record<string, Photo>)
  : {};

const { photos, problems } = await buildPhotos(cars, existing, { dir: 'public/photos' });
writeFileSync(CREDITS, `${JSON.stringify(photos, null, 2)}\n`);
console.log(`[photos] ${Object.keys(photos).length} of ${cars.length} ready`);
if (problems.length) {
  console.error(`[photos] failed:\n- ${problems.join('\n- ')}`);
  process.exitCode = 1;
}
