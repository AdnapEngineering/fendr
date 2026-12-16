import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { cars } from '../data/cars';

const topCard = (page: Page) => page.getByTestId('top-card');
const carName = async (page: Page) =>
  ((await topCard(page).getByRole('heading').textContent()) ?? '').trim();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const photosLoaded = (page: Page) =>
  page.evaluate(() => [...document.images].every(img => img.complete && img.naturalWidth > 0));

/** A real finger drag, through the browser's own touch handling. */
async function touchDrag(page: Page, distance: number, steps = 10) {
  const box = (await topCard(page).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 3;
  const client = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: number) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: at === undefined ? [] : [{ x: at, y }],
    });
  await send('touchStart', x);
  for (let step = 1; step <= steps; step++) {
    await send('touchMove', x + (distance * step) / steps);
    await page.waitForTimeout(16);
  }
  // Holding still first means only the distance counts, not the speed.
  await page.waitForTimeout(150);
  await send('touchMove', x + distance);
  await send('touchEnd');
}

test.describe('swiping', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(topCard(page)).toBeVisible();
  });

  for (const [direction, distance, result] of [
    ['right', 150, '1 liked'],
    ['left', -150, '0 liked'],
  ] as const) {
    test(`a drag to the ${direction} counts`, async ({ page }) => {
      const first = await carName(page);
      await touchDrag(page, distance);
      await expect(page.getByText(`1 of ${cars.length} cars seen, ${result}`)).toBeVisible();
      expect(await carName(page)).not.toBe(first);
    });
  }

  test('a short drag puts the card back', async ({ page }) => {
    const first = await carName(page);
    const start = (await topCard(page).boundingBox())!.x;
    await touchDrag(page, 50);
    await expect
      .poll(async () => Math.abs((await topCard(page).boundingBox())!.x - start))
      .toBeLessThan(1);
    expect(await carName(page)).toBe(first);
    await expect(page.getByText(/cars seen/)).toHaveCount(0);
  });

  test('buttons and arrow keys count, and are announced', async ({ page }) => {
    const first = await carName(page);
    await button(page, 'Like').click();
    await expect(page.getByRole('status')).toContainText(`Liked ${first}. Next: `);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText(`3 of ${cars.length} cars seen, 2 liked`)).toBeVisible();
  });

  test('swiped cards leave the page', async ({ page }) => {
    for (let i = 0; i < 3; i++) await button(page, 'Like').click();
    await expect(page.locator('.guide-sign')).toHaveCount(2);
  });

  test('undo works while the card is still flying away', async ({ page }) => {
    const first = await carName(page);
    await page.evaluate(() => {
      const press = (name: string) =>
        [...document.querySelectorAll('button')].find(b => b.textContent === name)!.click();
      press('Like');
      setTimeout(() => press('Undo'), 60);
    });
    await expect(button(page, 'Undo')).toBeDisabled();
    expect(await carName(page)).toBe(first);
    await expect.poll(async () => Math.round((await topCard(page).boundingBox())!.x)).toBe(16);
    await touchDrag(page, 150);
    await expect(page.getByText(`1 of ${cars.length} cars seen, 1 liked`)).toBeVisible();
  });

  test('quick taps each count once', async ({ page }) => {
    for (let i = 0; i < 8; i++) await button(page, i % 2 ? 'Pass' : 'Like').click({ delay: 0 });
    await expect(page.getByText(`8 of ${cars.length} cars seen, 4 liked`)).toBeVisible();
  });

  test('undo brings the car back and forgets the swipe', async ({ page }) => {
    await expect(button(page, 'Undo')).toBeDisabled();
    await button(page, 'Pass').click();
    const second = await carName(page);
    await button(page, 'Like').click();
    await button(page, 'Undo').click();
    await expect(page.getByText(`1 of ${cars.length} cars seen, 0 liked`)).toBeVisible();
    await expect.poll(() => carName(page)).toBe(second);
    // The card has to land back in place, not just be on the page.
    await expect.poll(async () => Math.round((await topCard(page).boundingBox())!.x)).toBe(16);
    await button(page, 'Pass').click();
    await expect(page.getByText(`2 of ${cars.length} cars seen, 0 liked`)).toBeVisible();
  });

  test('a reload keeps the progress and the next car', async ({ page }) => {
    await button(page, 'Like').click();
    await button(page, 'Pass').click();
    const next = await carName(page);
    await page.reload();
    await expect(page.getByText(`2 of ${cars.length} cars seen, 1 liked`)).toBeVisible();
    expect(await carName(page)).toBe(next);
  });

  test('the end lists the likes, and starting over asks first', async ({ page }) => {
    const liked = await carName(page);
    await button(page, 'Like').click();
    for (let i = 1; i < cars.length; i++) await button(page, 'Pass').click();
    await expect(page.getByRole('heading', { name: 'You’ve seen every car' })).toBeVisible();
    await expect(page.getByRole('listitem')).toHaveText([liked]);

    await button(page, 'Start over').click();
    await button(page, 'Erase my swipes and start over').click();
    await expect(topCard(page)).toBeVisible();
    await expect(page.getByText(/cars seen/)).toHaveCount(0);
  });
});

test('works without motion for people who turn it off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const first = await carName(page);
  await button(page, 'Like').click();
  await expect.poll(() => carName(page)).not.toBe(first);
  await button(page, 'Undo').click();
  await expect.poll(() => carName(page)).toBe(first);
});

for (const [width, height] of [
  [320, 568],
  [375, 667],
  [412, 915],
] as const) {
  test(`every car fits a ${width}x${height} screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    for (let i = 0; i < cars.length; i++) {
      const name = await carName(page);
      const hidden = await topCard(page)
        .locator('.guide-sign')
        .evaluate(
          sign =>
            sign.getBoundingClientRect().bottom - sign.parentElement!.getBoundingClientRect().bottom
        );
      expect(hidden, name).toBeLessThanOrEqual(1);
      await button(page, 'Pass').click();
    }
  });
}

test('lists every car with a working photo and its credit', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Photo credits' }).click();
  const items = page.getByRole('listitem');
  await expect(items).toHaveCount(cars.length);
  for (const item of await items.all()) {
    await item.scrollIntoViewIfNeeded();
    await expect(item.getByText(/^Photo by /)).toBeVisible();
    await expect(item.getByRole('link', { name: 'source' })).toBeVisible();
  }
  await expect.poll(() => photosLoaded(page)).toBe(true);
});

test('opens and swipes offline after a visit', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // The service worker controls pages from the second load on, and caches the photos it serves.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  // The two cards on the page and the five fetched ahead.
  await expect
    .poll(() => page.evaluate(async () => (await (await caches.open('photos')).keys()).length))
    .toBeGreaterThanOrEqual(7);

  await context.setOffline(true);
  await page.reload();
  await button(page, 'Like').click();
  await expect(page.getByText(`1 of ${cars.length} cars seen, 1 liked`)).toBeVisible();
  await expect.poll(() => photosLoaded(page)).toBe(true);
});

test('the first photo loads before any other is asked for', async ({ page }) => {
  const asked: string[] = [];
  let release = () => {};
  const held = new Promise<void>(resolve => (release = resolve));
  await page.route('**/photos/**', async route => {
    asked.push(route.request().url());
    if (asked.length === 1) await held;
    await route.continue();
  });
  await page.goto('/');
  await expect(topCard(page)).toBeVisible();
  await page.waitForTimeout(300);
  expect(asked).toHaveLength(1);

  release();
  // The next card and five more after it.
  await expect.poll(() => new Set(asked).size).toBe(7);
});

test('a photo that fails to load does not stop the swiping', async ({ page }) => {
  await page.route('**/photos/**', route => route.abort());
  await page.goto('/');
  await button(page, 'Like').click();
  await touchDrag(page, 150);
  await expect(page.getByText(`2 of ${cars.length} cars seen, 2 liked`)).toBeVisible();
});

test('can be installed', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = (await (await request.get(href!)).json()) as {
    display: string;
    icons: { src: string }[];
  };
  expect(manifest.display).toBe('standalone');
  for (const icon of manifest.icons) {
    expect((await request.get(icon.src)).headers()['content-type']).toBe('image/png');
  }
});

for (const path of ['/', '/cars']) {
  test(`has no accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('img').first()).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
