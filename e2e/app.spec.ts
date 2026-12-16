import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { cars } from '../data/cars';

test('lists every car with a working photo and its credit', async ({ page }) => {
  await page.goto('/');
  const items = page.getByRole('listitem');
  await expect(items).toHaveCount(cars.length);
  for (const item of await items.all()) {
    await item.scrollIntoViewIfNeeded();
    await expect(item.getByText(/^Photo by /)).toBeVisible();
    await expect
      .poll(() => item.getByRole('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
});

test('opens offline after a visit', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // The service worker controls pages from the second load on, and caches the photos it serves.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const photo = page.getByRole('img').first();
  await expect(photo).toBeVisible();
  await expect
    .poll(() => page.evaluate(async () => (await (await caches.open('photos')).keys()).length))
    .toBeGreaterThan(0);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Fendr' })).toBeVisible();
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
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

test('has no accessibility violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('listitem').first()).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
