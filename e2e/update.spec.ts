import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { expect, test as base } from '@playwright/test';

const dist = join(import.meta.dirname, '../dist');
const types: Record<string, string> = {
  '.avif': 'image/avif',
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

/** Serves the real build, and can switch to a newer version of it, as a deploy does. */
const test = base.extend<{ site: { url: string; deploy: (delay: number) => void } }>({
  site: async ({}, use) => {
    let deployed = false;
    /** How long photos take, so that the page is slow to finish loading. */
    let wait = 0;
    const server = createServer(async (request, response) => {
      const { pathname } = new URL(request.url!, 'http://localhost');
      const name = pathname === '/' ? '/index.html' : pathname;
      if (name.startsWith('/photos/') && wait) await new Promise(done => setTimeout(done, wait));
      try {
        let body: Buffer | string = await readFile(join(dist, name));
        if (deployed && name === '/index.html') {
          body = body.toString().replace(/<title>.*<\/title>/, '<title>New version</title>');
        }
        if (deployed && name === '/sw.js') {
          body = body.toString().replace(/(url:"index\.html",revision:")\w+/, '$1new');
        }
        response.writeHead(200, {
          'content-type': types[extname(name)] ?? 'application/octet-stream',
          'cache-control': 'no-cache',
        });
        response.end(body);
      } catch {
        response.writeHead(404).end();
      }
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    await use({
      url: `http://127.0.0.1:${port}/`,
      deploy: delay => {
        deployed = true;
        wait = delay;
      },
    });
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  },
});

for (const [speed, delay] of [
  ['', 0],
  [' on a slow connection', 2000],
] as const) {
  test(`a returning visitor gets a new version without doing anything${speed}`, async ({
    page,
    site,
  }) => {
    let loads = 0;
    page.on('load', () => loads++);
    await page.goto(site.url);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // Time for a reload that should not happen: there is nothing newer on a first visit.
    await page.waitForTimeout(500);
    expect(loads).toBe(1);

    const progress = page.getByText('1 of 20 swipes, 1 liked');
    await page.getByRole('button', { name: 'Like', exact: true }).click();
    await expect(progress).toBeVisible();

    site.deploy(delay);
    await page.goto(site.url, { waitUntil: 'commit' });
    await expect(page).toHaveTitle('New version', { timeout: 15_000 });
    await expect(progress).toBeVisible();
  });
}

test('a new version takes over even if photos are asked for just as it does', async ({
  page,
  site,
}) => {
  await page.goto(site.url);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  site.deploy(60);
  await page.goto(site.url, { waitUntil: 'commit' });
  // Chrome stops the old version once it is idle. A request in the few milliseconds that takes starts
  // it again, and Chrome then forgets to switch. Short random gaps hit that moment nearly every time.
  await page
    .evaluate(async () => {
      const end = performance.now() + 4000;
      for (let n = 0; performance.now() < end; n++) {
        await fetch(`/photos/honda-civic.avif?n=${n}`).then(response => response.blob());
        await new Promise(resolve => setTimeout(resolve, Math.random() * 14));
      }
    })
    // The new version reloads the page, which ends this early.
    .catch(() => {});
  await expect(page).toHaveTitle('New version', { timeout: 15_000 });
});
