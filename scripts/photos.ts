import { existsSync } from 'node:fs';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import type { CarInput, Photo } from '../src/lib/catalog';

const API = 'https://commons.wikimedia.org/w/api.php';
const HEADERS = { 'User-Agent': 'fendr-photo-builder/1.0' };
/** Sharp on a phone-width card without making the offline download heavy. */
const WIDTH = 960;
/** Busy photos are compressed harder until they fit, so no card is much slower than the rest. */
const MAX_BYTES = 70_000;
const QUALITIES = [52, 46, 40, 34, 28];

type Car = Pick<CarInput, 'id' | 'photoFile'>;
type ImageInfo = {
  thumburl: string;
  descriptionurl: string;
  extmetadata: Record<string, { value: string } | undefined>;
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };

/** Commons wraps author names in HTML links; the credit needs just the text. */
export function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&(amp|lt|gt|quot|nbsp);/g, (_, name: string) => ENTITIES[name]!)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Only licenses that allow reuse with credit. Anything else must be a different photo. */
export function isAllowedLicense(license: string): boolean {
  return /^(CC0|CC BY(-SA)? \d|Public domain)/i.test(license);
}

async function getWithRetry(url: string, fetchFn: typeof fetch, waitMs: number): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetchFn(url, {
      headers: HEADERS,
      signal: AbortSignal.timeout(30_000),
    });
    if (response.ok) return response;
    if (attempt === 4 || (response.status !== 429 && response.status < 500)) {
      throw new Error(`HTTP ${response.status}`);
    }
    await new Promise(resolve => setTimeout(resolve, waitMs * attempt));
  }
}

async function compress(original: Buffer) {
  const resized = sharp(original)
    .autoOrient()
    .resize(WIDTH, undefined, { withoutEnlargement: true });
  let image;
  for (const quality of QUALITIES) {
    image = await resized
      .clone()
      .avif({ quality, effort: 6 })
      .toBuffer({ resolveWithObject: true });
    if (image.data.length <= MAX_BYTES) break;
  }
  return image!;
}

/**
 * Downloads each car's Commons photo as a resized AVIF and returns the credit for every car.
 * Cars already downloaded keep their file and credit. Unlike a decorative image, a missing photo
 * leaves a blank card, so every failure is reported, after the other cars have been tried.
 */
export async function buildPhotos(
  cars: Car[],
  existing: Record<string, Photo>,
  { dir, fetchFn = fetch, waitMs = 2_000 }: { dir: string; fetchFn?: typeof fetch; waitMs?: number }
): Promise<{ photos: Record<string, Photo>; problems: string[] }> {
  await mkdir(dir, { recursive: true });
  const photos: Record<string, Photo> = {};
  const problems: string[] = [];

  for (const { id, photoFile } of cars) {
    const path = join(dir, `${id}.avif`);
    const kept = existing[id];
    if (kept?.file === photoFile && existsSync(path)) {
      photos[id] = kept;
      continue;
    }
    try {
      // Wikimedia turns away clients that ask too quickly.
      await new Promise(resolve => setTimeout(resolve, waitMs / 2));
      const query = new URLSearchParams({
        action: 'query',
        format: 'json',
        formatversion: '2',
        prop: 'imageinfo',
        iiprop: 'url|extmetadata',
        iiurlwidth: '1280',
        iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
        titles: `File:${photoFile}`,
      });
      const result = (await (await getWithRetry(`${API}?${query}`, fetchFn, waitMs)).json()) as {
        query?: { pages?: { imageinfo?: ImageInfo[] }[] };
      };
      const info = result.query?.pages?.[0]?.imageinfo?.[0];
      if (!info) throw new Error('not found on Commons');

      const license = plainText(info.extmetadata.LicenseShortName?.value ?? '');
      const author = plainText(info.extmetadata.Artist?.value ?? '');
      if (!isAllowedLicense(license)) throw new Error(`license "${license}" is not allowed`);
      if (!author) throw new Error('no author given');

      const original = await (await getWithRetry(info.thumburl, fetchFn, waitMs)).arrayBuffer();
      const image = await compress(Buffer.from(original));
      await writeFile(path, image.data);
      photos[id] = {
        file: photoFile,
        author,
        license,
        licenseUrl: info.extmetadata.LicenseUrl?.value ?? null,
        sourceUrl: info.descriptionurl,
        width: image.info.width,
        height: image.info.height,
      };
    } catch (error) {
      problems.push(`${id}: ${(error as Error).message}`);
    }
  }

  const wanted = new Set(cars.map(car => `${car.id}.avif`));
  for (const file of await readdir(dir)) {
    if (/\.(avif|webp)$/.test(file) && !wanted.has(file)) await rm(join(dir, file));
  }
  return { photos, problems };
}
