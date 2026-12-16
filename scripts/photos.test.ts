import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildPhotos, isAllowedLicense, plainText } from './photos';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'fendr-photos-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const car = { id: 'ford-bronco', photoFile: 'Bronco.jpg' };
const meta = (license = 'CC BY-SA 4.0', artist = '<a href="//x">Kev &amp; Co</a>') => ({
  query: {
    pages: [
      {
        imageinfo: [
          {
            thumburl: 'https://upload.example/Bronco.jpg',
            descriptionurl: 'https://commons.wikimedia.org/wiki/File:Bronco.jpg',
            extmetadata: {
              Artist: { value: artist },
              LicenseShortName: { value: license },
              LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' },
            },
          },
        ],
      },
    ],
  },
});
async function commons(body: object) {
  const picture = await sharp({
    create: { width: 1280, height: 800, channels: 3, background: 'gray' },
  })
    .jpeg()
    .toBuffer();
  return vi.fn(async (url: string | URL | Request) =>
    String(url).startsWith('https://commons')
      ? Response.json(body)
      : new Response(new Uint8Array(picture))
  ) as unknown as typeof fetch;
}

describe('buildPhotos', () => {
  it('saves a resized photo with its credit', async () => {
    const { photos, problems } = await buildPhotos(
      [car],
      {},
      { dir, fetchFn: await commons(meta()), waitMs: 0 }
    );
    expect(problems).toEqual([]);
    expect(photos['ford-bronco']).toMatchObject({
      file: 'Bronco.jpg',
      author: 'Kev & Co',
      license: 'CC BY-SA 4.0',
      width: 960,
      height: 600,
    });
    expect(existsSync(join(dir, 'ford-bronco.avif'))).toBe(true);
  });

  it('reports a photo that is not on Commons', async () => {
    const fetchFn = await commons({ query: { pages: [{ missing: true }] } });
    const { photos, problems } = await buildPhotos([car], {}, { dir, fetchFn, waitMs: 0 });
    expect(problems).toEqual(['ford-bronco: not found on Commons']);
    expect(photos).toEqual({});
  });

  it('refuses a license that does not allow reuse', async () => {
    const fetchFn = await commons(meta('Fair use'));
    expect((await buildPhotos([car], {}, { dir, fetchFn, waitMs: 0 })).problems[0]).toMatch(
      /not allowed/
    );
  });

  it('refuses a photo with no author to credit', async () => {
    const fetchFn = await commons(meta('CC BY 4.0', ' '));
    expect((await buildPhotos([car], {}, { dir, fetchFn, waitMs: 0 })).problems[0]).toMatch(
      /no author/
    );
  });

  it('retries when Wikimedia is busy', async () => {
    const working = await commons(meta());
    const fetchFn = vi
      .fn(working)
      .mockImplementationOnce(async () => new Response('', { status: 429 }));
    expect((await buildPhotos([car], {}, { dir, fetchFn, waitMs: 0 })).problems).toEqual([]);
  });

  it('does not download a photo it already has, and removes ones no car uses', async () => {
    const first = await buildPhotos([car], {}, { dir, fetchFn: await commons(meta()), waitMs: 0 });
    writeFileSync(join(dir, 'old-car.avif'), '');
    const fetchFn = await commons(meta());
    const second = await buildPhotos([car], first.photos, { dir, fetchFn, waitMs: 0 });
    expect(fetchFn).not.toHaveBeenCalled();
    expect(second.photos).toEqual(first.photos);
    expect(existsSync(join(dir, 'old-car.avif'))).toBe(false);
  });
});

describe('credits', () => {
  it('turns Commons HTML into plain text', () => {
    expect(plainText('<b>A&nbsp;B</b> &#39;C&#39;')).toBe("A B 'C'");
  });

  it.each([
    ['CC BY-SA 4.0', true],
    ['CC BY 2.0', true],
    ['CC0', true],
    ['Public domain', true],
    ['CC BY-NC 4.0', false],
    ['CC BY-ND 4.0', false],
    ['', false],
  ])('%s allowed: %s', (license, allowed) => {
    expect(isAllowedLicense(license)).toBe(allowed);
  });
});
