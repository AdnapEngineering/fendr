import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { cars } from '../data/cars';

const topCard = (page: Page) => page.getByTestId('top-card');
const carName = async (page: Page) =>
  ((await topCard(page).getByRole('heading').textContent()) ?? '').trim();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const photosLoaded = (page: Page) =>
  page.evaluate(() => [...document.images].every(img => img.complete && img.naturalWidth > 0));

type Drag = { drift?: number; pace?: number; hold?: number; end?: 'release' | 'cancel' | 'keep' };

/**
 * Drags the top card sideways. Chromium gets real touches through its own gesture handling;
 * WebKit has no way to send those, so it gets a mouse, which takes the same path in our code.
 */
async function drag(page: Page, distance: number, options: Drag = {}) {
  // Holding still before letting go means only the distance counts, not the speed.
  const { drift = 0, pace = 16, hold = 150, end = 'release' } = options;
  const box = (await topCard(page).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 3;
  const steps = 8;
  const touch = page.context().browser()!.browserType().name() === 'chromium';
  const client = touch ? await page.context().newCDPSession(page) : null;
  const send = (
    type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
    at?: number,
    down = 0
  ) =>
    client!.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: at === undefined ? [] : [{ x: at, y: y + down }],
    });

  if (client) await send('touchStart', x);
  else {
    await page.mouse.move(x, y);
    await page.mouse.down();
  }
  for (let step = 1; step <= steps; step++) {
    const at = x + (distance * step) / steps;
    const down = (drift * step) / steps;
    await (client ? send('touchMove', at, down) : page.mouse.move(at, y + down));
    if (pace) await page.waitForTimeout(pace);
  }
  if (hold) {
    await page.waitForTimeout(hold);
    await (client
      ? send('touchMove', x + distance, drift)
      : page.mouse.move(x + distance, y + drift));
  }
  const release = () => (client ? send('touchEnd') : page.mouse.up());
  if (end === 'release') await release();
  if (end === 'cancel') await send('touchCancel');
  return release;
}

/**
 * A fast, short drag. Each step of drag() is a round trip to the browser, which makes it too slow on
 * a busy computer, so this sends everything at once and says when each touch happened.
 */
async function flick(page: Page, distance: number) {
  const box = (await topCard(page).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 3;
  if (page.context().browser()!.browserType().name() !== 'chromium') {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await Promise.all([page.mouse.move(x + distance, y, { steps: 4 }), page.mouse.up()]);
    return;
  }
  const client = await page.context().newCDPSession(page);
  const start = Date.now() / 1000;
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', step: number) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: x + (distance * step) / 4, y }],
      timestamp: start + step * 0.016,
    });
  await Promise.all([
    send('touchStart', 0),
    ...[1, 2, 3, 4].map(step => send('touchMove', step)),
    send('touchEnd', 4.5),
  ]);
}

/** Waits for the top card to be back in its resting place. */
const atRest = (page: Page) =>
  expect
    .poll(() =>
      topCard(page).evaluate(card =>
        Math.abs(card.getBoundingClientRect().x - card.parentElement!.getBoundingClientRect().x)
      )
    )
    .toBeLessThan(1);

const seen = (page: Page, count: number, liked: number) =>
  expect(page.getByText(`${count} of 20 swipes, ${liked} liked`)).toBeVisible();

/** Puts swipes in storage, as if they were made earlier, and loads the page with them. */
async function withSwipes(
  page: Page,
  swipes: { car: string; liked: boolean }[],
  resumedAt: number | null = null,
  seed = 1
) {
  await page.evaluate(
    ([swipes, resumedAt, seed]) =>
      localStorage.setItem(
        'fendr:swipes',
        JSON.stringify({
          version: 1,
          seed,
          swipes: swipes.map(swipe => ({ ...swipe, at: 1 })),
          resumedAt,
        })
      ),
    [swipes, resumedAt, seed] as const
  );
  await page.reload();
}

/** Starts the deck with all but the last few cars already passed, however many cars there are. */
const skipToLast = (page: Page, left: number) =>
  withSwipes(
    page,
    cars.slice(left).map(({ id }) => ({ car: id, liked: false })),
    cars.length - left
  );

test.describe('swiping', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(topCard(page)).toBeVisible();
  });

  for (const [direction, distance, liked] of [
    ['right', 150, 1],
    ['left', -150, 0],
  ] as const) {
    test(`a drag to the ${direction} counts`, async ({ page }) => {
      const first = await carName(page);
      await drag(page, distance);
      await seen(page, 1, liked);
      expect(await carName(page)).not.toBe(first);
    });
  }

  for (const [how, drift] of [
    ['straight', 0],
    ['drifting down', 60],
    ['drifting up', -60],
  ] as const) {
    test(`a slow swipe counts, ${how}`, async ({ page }) => {
      // A small phone, where the page can scroll and compete for the finger.
      await page.setViewportSize({ width: 375, height: 500 });
      await drag(page, 75, { drift, pace: 100 });
      await seen(page, 1, 1);
    });
  }

  test('a scroll that wanders sideways leaves the card alone', async ({ page }) => {
    const first = await carName(page);
    await drag(page, 30, { drift: -120, pace: 30 });
    await atRest(page);
    expect(await carName(page)).toBe(first);
  });

  test('a short drag puts the card back', async ({ page }) => {
    const first = await carName(page);
    await drag(page, 50);
    await atRest(page);
    expect(await carName(page)).toBe(first);
    await expect(page.getByText(/swipes, \d/)).toHaveCount(0);
  });

  test.describe('flicks', () => {
    // Speed can't be staged exactly: on an overloaded computer the touches arrive too late to be one.
    test.describe.configure({ retries: 2 });
    test('a quick flick counts even when it is short', async ({ page }) => {
      await flick(page, 55);
      await seen(page, 1, 1);
    });
  });

  test('a drag the browser takes over does not count', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can cancel a touch');
    await drag(page, 150, { end: 'cancel' });
    await atRest(page);
    await expect(page.getByText(/swipes, \d/)).toHaveCount(0);
  });

  test('a swipe by key during a drag counts once', async ({ page }) => {
    const release = await drag(page, 150, { end: 'keep' });
    await page.keyboard.press('ArrowRight');
    await release();
    await page.waitForTimeout(400);
    await seen(page, 1, 1);
    await atRest(page);
  });

  test('undo during a drag swipes nothing', async ({ page }) => {
    const first = await carName(page);
    await button(page, 'Pass').click();
    const second = await carName(page);
    const release = await drag(page, 150, { end: 'keep' });
    await button(page, 'Undo').evaluate((undo: HTMLButtonElement) => undo.click());
    await release();
    await atRest(page);
    expect(await carName(page)).toBe(first);
    await button(page, 'Pass').click();
    expect(await carName(page)).toBe(second);
    await atRest(page);
  });

  test('a mouse released off the card does not leave it stuck', async ({ page }) => {
    const box = (await topCard(page).boundingBox())!;
    const send = (type: string, x: number, buttons: number) =>
      topCard(page).dispatchEvent(type, {
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
        button: type === 'pointermove' ? -1 : 0,
        buttons,
        clientX: x,
        clientY: box.y + 5,
      });
    await send('pointerdown', 200, 1);
    await send('pointermove', 330, 0);
    await atRest(page);
    await expect(page.getByText(/swipes, \d/)).toHaveCount(0);
  });

  test('dragging does not make the page wider', async ({ page }) => {
    const release = await drag(page, 140, { end: 'keep' });
    await page.evaluate(() => window.scrollTo(200, 0));
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
    await release();
  });

  test('undo puts the car back on top after the catalog changes', async ({ page }) => {
    // Swiped in an order this deck would never have dealt, with one car no longer in the catalog.
    await withSwipes(
      page,
      ['kia-carnival', 'toyota-4runner', 'a-car-we-removed'].map(car => ({ car, liked: true }))
    );
    await button(page, 'Undo').click();
    await expect(page.getByRole('status')).toHaveText('Back to Toyota 4Runner.');
    expect(await carName(page)).toBe('Toyota 4Runner');
  });

  test('buttons and arrow keys count, and are announced', async ({ page }) => {
    const first = await carName(page);
    await button(page, 'Like').click();
    await expect(page.getByRole('status')).toContainText(`Liked ${first}. Next: `);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await seen(page, 3, 2);
  });

  test('swiped cards leave the page', async ({ page }) => {
    for (let i = 0; i < 3; i++) await button(page, 'Like').click();
    await expect(page.locator('.pile .guide-sign')).toHaveCount(2);
  });

  test('undo works while the card is still flying away', async ({ page }) => {
    const first = await carName(page);
    await page.evaluate(() => {
      const press = (name: string) =>
        [...document.querySelectorAll('button')].find(b => b.innerText.trim() === name)!.click();
      press('Like');
      setTimeout(() => press('Undo'), 60);
    });
    await expect(button(page, 'Undo')).toBeDisabled();
    expect(await carName(page)).toBe(first);
    await atRest(page);
    await drag(page, 150);
    await seen(page, 1, 1);
  });

  test('quick taps each count once', async ({ page }) => {
    for (let i = 0; i < 8; i++) await button(page, i % 2 ? 'Pass' : 'Like').click({ delay: 0 });
    await seen(page, 8, 4);
  });

  test('undo brings the car back and forgets the swipe', async ({ page }) => {
    await expect(button(page, 'Undo')).toBeDisabled();
    await button(page, 'Pass').click();
    const second = await carName(page);
    await button(page, 'Like').click();
    await button(page, 'Undo').click();
    await seen(page, 1, 0);
    await expect.poll(() => carName(page)).toBe(second);
    // The card has to land back in place, not just be on the page.
    await atRest(page);
    await button(page, 'Pass').click();
    await seen(page, 2, 0);
  });

  test('a reload keeps the progress and the next car', async ({ page }) => {
    await button(page, 'Like').click();
    await button(page, 'Pass').click();
    const next = await carName(page);
    await page.reload();
    await seen(page, 2, 1);
    expect(await carName(page)).toBe(next);
  });

  test('the end is announced, lists the likes and can be undone', async ({ page }) => {
    await skipToLast(page, 3);
    const liked = await carName(page);
    await button(page, 'Like').click();
    await button(page, 'Pass').click();
    await button(page, 'Pass').click();
    await expect(page.getByRole('heading', { name: 'No clear pattern yet' })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('Here are your results.');
    await expect(page.getByRole('listitem').getByRole('heading')).toHaveText([liked]);
    await expect(button(page, 'Keep swiping')).toHaveCount(0);
    // Focus follows to the new screen instead of falling back to the top of the page.
    const focusInMain = () => page.evaluate(() => !!document.activeElement?.closest('main'));
    expect(await focusInMain()).toBe(true);

    // Every car has been seen, so there is nothing to go back to.
    await button(page, 'Start over').click();
    await page.waitForTimeout(600); // Sooner would be a double tap.
    await button(page, 'Erase my swipes and start over').click();
    await expect(topCard(page)).toBeVisible();
    expect(await focusInMain()).toBe(true);
  });

  test('starting over asks first', async ({ page }) => {
    await skipToLast(page, 1);
    await button(page, 'Pass').click();
    const before = await button(page, 'Start over').boundingBox();
    await button(page, 'Start over').dblclick();
    // The longer question must not move the button out from under the finger.
    expect(await button(page, 'Erase my swipes and start over').boundingBox()).toEqual(before);
    await page.waitForTimeout(600); // Sooner would be a double tap.
    await button(page, 'Erase my swipes and start over').click();
    await expect(topCard(page)).toBeVisible();
    await expect(page.getByText(/swipes, \d/)).toHaveCount(0);
  });
});

test.describe('results', () => {
  const result = (page: Page) => page.getByRole('heading', { name: 'Your kind of car' });
  const bodies = new Map(cars.map(car => [`${car.make} ${car.model}`, car.body]));
  /** Swipes as someone who likes these body styles, until the deck stops. */
  async function swipeAs(page: Page, loves: string[], most = 30) {
    for (let n = 1; n <= most; n++) {
      const name = await carName(page);
      await page.keyboard.press(loves.includes(bodies.get(name)!) ? 'ArrowRight' : 'ArrowLeft');
      await expect
        .poll(() => topCard(page).or(page.locator('main h1')).last().textContent())
        .not.toContain(name);
      if (!(await topCard(page).count())) {
        await expect(page.locator('main h1')).not.toHaveText('Do you like this car?');
        return n;
      }
    }
    return most;
  }

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(topCard(page)).toBeVisible();
  });

  test('come within 20 swipes and suggest unseen cars in the style they like', async ({ page }) => {
    const swipes = await swipeAs(page, ['sedan']);
    expect(swipes).toBeGreaterThanOrEqual(12);
    expect(swipes).toBeLessThanOrEqual(20);
    await expect(result(page)).toBeVisible();
    // The sections with cars, so not the one about their personality.
    const section = page.locator('section', { has: page.getByRole('list') });
    await expect(section.getByRole('heading', { level: 2 })).toHaveText(['Sedan']);
    await expect(section.getByRole('list')).toHaveCount(3);
    const [suggested, more, liked] = await section.getByRole('list').all();
    // Models outside the deck, a few at first and then all.
    await expect(more!.getByRole('listitem')).toHaveCount(8);
    await section.getByRole('button', { name: /^Show all \d+ sedans$/ }).click();
    await expect(more!).toContainText('Hyundai Sonata');
    await section.getByRole('button', { name: 'Show fewer' }).click();
    await expect(more!.getByRole('listitem')).toHaveCount(8);
    expect(await suggested!.getByRole('listitem').count()).toBeGreaterThanOrEqual(2);
    expect(await liked!.getByRole('listitem').count()).toBeGreaterThanOrEqual(3);
    for (const name of await section.getByRole('listitem').getByRole('heading').allTextContents()) {
      expect(bodies.get(name), name).toBe('sedan');
    }
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // A reload must not lose them.
    await page.reload();
    await expect(result(page)).toBeVisible();
  });

  test('open a car’s details, with its photo credit', async ({ page }) => {
    await swipeAs(page, ['off-road-suv']);
    const tile = page.locator('section').getByRole('listitem').getByRole('button').first();
    const name = (await tile.textContent())!;
    await tile.click();
    const details = page.getByRole('dialog', { name });
    await expect(details).toContainText('Seats, at most');
    await expect(details).toContainText('Runs on');
    await expect(details.getByRole('link', { name: /^Photo: / })).toHaveAttribute('href', /^https/);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(details).toHaveCount(0);
    await tile.click();
    // Outside the details, on the darkened page.
    await page.mouse.click(10, 10);
    await expect(details).toHaveCount(0);
  });

  test('let someone keep swiping and come back', async ({ page }) => {
    // A deck that takes all 20 swipes to show a pattern. The About sign says "20 swipes" too.
    await withSwipes(page, [], null, 640);
    const swipes = await swipeAs(page, ['off-road-suv']);
    expect(swipes).toBe(20);
    await button(page, 'Keep swiping').click();
    await expect(page.getByText(new RegExp(`${swipes} swipes, \\d`))).toBeVisible();
    await button(page, 'Pass').click();
    await page.reload();
    await expect(page.getByText(new RegExp(`${swipes + 1} swipes, \\d`))).toBeVisible();
    await button(page, 'See results').click();
    await expect(result(page)).toBeVisible();

    await button(page, 'Keep swiping').click();
    expect(await swipeAs(page, ['off-road-suv'])).toBe(10);
    await expect(result(page)).toBeVisible();
  });

  test('say so when there is no pattern, and can be undone', async ({ page }) => {
    for (let n = 0; n < 19; n++) await page.keyboard.press('ArrowLeft');
    const last = await carName(page);
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('heading', { name: 'Nothing yet' })).toBeVisible();
    // What to do next is in view without scrolling, and the deck can still take back a slip.
    await expect(button(page, 'Keep swiping')).toBeInViewport({ ratio: 1 });
    await button(page, 'Keep swiping').click();
    await button(page, 'Undo').click();
    await expect.poll(() => carName(page)).toBe(last);
    await expect(page.getByText('19 swipes, ')).toBeVisible();
  });
});

test('cards do not fly for people who turn motion off', async ({ page }) => {
  await page.addInitScript(() => {
    const moved: boolean[] = ((window as unknown as { moved: boolean[] }).moved = []);
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      moved.push(JSON.stringify(frames).includes('transform'));
      return animate.call(this, frames, options);
    };
  });
  const animations = () => page.evaluate(() => (window as unknown as { moved: boolean[] }).moved);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const first = await carName(page);
  await button(page, 'Like').click();
  await expect.poll(() => carName(page)).not.toBe(first);
  await button(page, 'Undo').click();
  await expect.poll(() => carName(page)).toBe(first);
  await drag(page, 50);
  expect(await animations()).toEqual([false]);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await button(page, 'Like').click();
  expect(await animations()).toEqual([false, true]);
});

for (const [width, height] of [
  [320, 568],
  [375, 553], // An iPhone SE with Safari's toolbars showing.
  [375, 667],
  [412, 915],
] as const) {
  test(`every car fits a ${width}x${height} screen, on a sign of the same height`, async ({
    page,
  }) => {
    test.slow(); // Goes through the whole catalog.
    await page.setViewportSize({ width, height });
    await page.goto('/');
    // As if they had just chosen to keep swiping, over and over, so no results come between cars.
    await withSwipes(page, [], 1000);
    const progress = page.getByText(/Swipe right|swipes, \d/).filter({ visible: true });
    let usual: number | undefined;
    let nameSize: string | undefined;
    for (let i = 0; i < cars.length; i++) {
      const name = await carName(page);
      const sign = await topCard(page)
        .locator('.guide-sign')
        .evaluate(element => {
          const { bottom, height } = element.getBoundingClientRect();
          return { height, hidden: bottom - element.parentElement!.getBoundingClientRect().bottom };
        });
      expect(sign.hidden, name).toBeLessThanOrEqual(1);
      usual ??= sign.height;
      expect(Math.abs(sign.height - usual), name).toBeLessThan(1);
      const lettering = await topCard(page)
        .locator('.model-name')
        .evaluate(element => {
          const text = document.createRange();
          text.selectNodeContents(element);
          const edge = element.getBoundingClientRect().right;
          return {
            size: getComputedStyle(element).fontSize,
            over: text.getBoundingClientRect().right - edge,
          };
        });
      nameSize ??= lettering.size;
      expect(lettering.size, name).toBe(nameSize);
      expect(lettering.over, name).toBeLessThanOrEqual(0);
      await expect(progress).toBeInViewport({ ratio: 1 });
      await page.keyboard.press('ArrowLeft');
      await expect
        .poll(() => topCard(page).or(page.getByText('Nothing yet')).first().textContent())
        .not.toContain(name);
    }
  });
}

test('a photo fills its space or is shown whole, and never loses its sides', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  for (const [id, whole] of [
    ['buick-regal-tourx', true], // The widest photo.
    ['chevrolet-tahoe', false], // The tallest one.
  ] as const) {
    await page.goto('/');
    await page.evaluate(
      car =>
        localStorage.setItem(
          'fendr:swipes',
          JSON.stringify({ version: 1, seed: 1, swipes: [{ car, liked: true, at: 1 }] })
        ),
      id
    );
    await page.reload();
    await button(page, 'Undo').click();
    await atRest(page);
    const { photo, space } = await topCard(page)
      .getByRole('img')
      .evaluate(element => ({
        // Not the bounding boxes: those grow while the card is tilted.
        photo: { width: element.clientWidth, height: element.clientHeight },
        space: {
          width: element.parentElement!.clientWidth,
          height: element.parentElement!.clientHeight,
        },
      }));
    expect(space.height, id).toBe(200);
    expect(photo.width, id).toBe(space.width);
    expect(photo.height <= space.height, id).toBe(whole);
  }
});

test('on a phone the buttons lie on the sign, clear of its text, and are easy to hit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const sign = (await topCard(page).locator('.guide-sign').boundingBox())!;
  const facts = (await topCard(page).locator('dl').boundingBox())!;
  for (const name of ['Pass', 'Undo', 'Like']) {
    const box = (await button(page, name).boundingBox())!;
    expect(box.y, name).toBeGreaterThanOrEqual(facts.y + facts.height);
    expect(box.y + box.height, name).toBeLessThanOrEqual(sign.y + sign.height);
    expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(44);
  }
});

test('large text keeps the buttons on the sign and the heading clear of it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await page.evaluate(() => void (document.documentElement.style.fontSize = '130%'));
  const sign = (await topCard(page).locator('.guide-sign').boundingBox())!;
  for (const name of ['Pass', 'Undo', 'Like']) {
    const { box, over } = await button(page, name).evaluate(element => ({
      box: element.getBoundingClientRect().toJSON() as DOMRect,
      over: element.scrollWidth - element.clientWidth,
    }));
    expect(over, name).toBeLessThanOrEqual(0);
    expect(box.x, name).toBeGreaterThanOrEqual(sign.x);
    expect(box.x + box.width, name).toBeLessThanOrEqual(sign.x + sign.width);
  }
  // The space for the photo: a tall photo itself starts above it, out of sight.
  const photo = (await topCard(page).getByRole('img').locator('..').boundingBox())!;
  const heading = await page.getByRole('heading', { level: 1 }).evaluate(element => {
    const text = document.createRange();
    text.selectNodeContents(element);
    return text.getBoundingClientRect().bottom;
  });
  expect(heading).toBeLessThanOrEqual(photo.y + 1);
});

test('lists every car with a working photo and its credit', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'About & credits' }).click();
  const items = page.getByRole('listitem').filter({ has: page.getByRole('heading') });
  await expect(items).toHaveCount(cars.length);
  for (const item of await items.all()) {
    await item.scrollIntoViewIfNeeded();
    await expect(item.getByText(/^Photo by /)).toBeVisible();
    await expect(item.getByRole('link', { name: 'source' })).toBeVisible();
  }
  await expect.poll(() => photosLoaded(page)).toBe(true);
});

test('opens and swipes offline after a visit', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright cannot take a WebKit service worker offline');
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
  await seen(page, 1, 1);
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
  // The page itself never finishes loading while the photo is held back.
  await page.goto('/', { waitUntil: 'commit' });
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
  // Its body style takes its place.
  const photo = topCard(page).getByRole('img', { name: /the photo did not load/ });
  await expect(photo.locator('svg')).toBeVisible();
  await expect(topCard(page).locator('img[src*="/photos/"]')).toHaveCount(0);
  await button(page, 'Like').click();
  await drag(page, 150);
  await seen(page, 2, 2);
});

test('link previews point at a picture that exists', async ({ page, request }) => {
  await page.goto('/');
  const content = (name: string) =>
    page.locator(`meta[property="og:${name}"]`).getAttribute('content');
  // Apps that show previews ignore an address without the site's name in it.
  const site = (await content('url'))!;
  const image = (await content('image'))!;
  expect(site).toMatch(/^https:\/\/.+\/$/);
  expect(image.startsWith(site)).toBe(true);
  const picture = await request.get(new URL(image).pathname);
  expect(picture.headers()['content-type']).toBe('image/png');
});

test('runs under the security headers of the live site', async ({ page }) => {
  const refused: string[] = [];
  page.on('console', message => {
    if (/Content.Security.Policy/i.test(message.text())) refused.push(message.text());
  });
  const response = (await page.goto('/'))!;
  expect(response.headers()['content-security-policy']).toContain("default-src 'self'");
  await expect(topCard(page)).toBeVisible();
  await page.goto('/cars');
  await expect(page.getByRole('img').first()).toBeVisible();
  expect(refused).toEqual([]);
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

for (const path of ['/', '/cars', '/nope']) {
  test(`has no accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path !== '/nope') await expect(page.getByRole('img').first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

test.describe('on a computer', () => {
  // A 1366x768 laptop, less the browser's toolbars. Often what a recruiter opens a link on.
  test.use({ viewport: { width: 1366, height: 657 }, isMobile: false, hasTouch: false });
  const about = (page: Page) => page.getByRole('complementary', { name: 'About Fendr' });
  const phone = (page: Page) => page.getByRole('complementary', { name: 'Made for your phone' });

  test('a small computer or a tablet has a shorter sign that fits', async ({ page }) => {
    const built = about(page).getByRole('heading', { name: 'How it’s built' });
    await page.goto('/');
    await expect(built).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 657 });
    await expect(built).toBeHidden();
    await expect(about(page)).toBeInViewport({ ratio: 1 });
    await expect(about(page).getByRole('link', { name: 'Code on GitHub' })).toBeVisible();
  });

  test('the deck has what Fendr is and a way onto a phone beside it', async ({ page }) => {
    await page.goto('/');
    const pile = (await page.locator('.pile').boundingBox())!;
    for (const sign of [about(page), phone(page)]) {
      await expect(sign).toBeInViewport({ ratio: 1 });
      const box = (await sign.boundingBox())!;
      // Clear of the card, on one side or the other.
      expect(box.x + box.width <= pile.x || box.x >= pile.x + pile.width).toBe(true);
    }
    await expect(about(page).getByRole('link', { name: 'Code on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/AdnapEngineering/fendr'
    );
    await expect(phone(page).getByRole('img')).toHaveJSProperty('complete', true);
    expect(
      await phone(page)
        .getByRole('img')
        .evaluate(img => (img as HTMLImageElement).naturalWidth)
    ).toBeGreaterThan(0);
    // The buttons say which key does the same, and fit without scrolling.
    for (const [name, key] of [
      ['Pass', 'ArrowLeft'],
      ['Like', 'ArrowRight'],
    ] as const) {
      await expect(button(page, name)).toHaveAttribute('aria-keyshortcuts', key);
      await expect(button(page, name).locator('kbd')).toBeVisible();
      await expect(button(page, name)).toBeInViewport({ ratio: 1 });
    }
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test('results spread out four to a row, with what Fendr is at the end', async ({ page }) => {
    await page.goto('/');
    const trucks = cars.filter(car => car.body === 'truck').slice(0, 4);
    const others = cars.filter(car => car.body !== 'truck').slice(0, 10);
    await withSwipes(page, [
      ...others.map(({ id }) => ({ car: id, liked: false })),
      ...trucks.map(({ id }) => ({ car: id, liked: true })),
    ]);
    await expect(page.getByRole('heading', { name: 'Your kind of car' })).toBeVisible();
    // The side signs belong to the deck: there is no room beside the results.
    await expect(phone(page)).toBeHidden();
    const liked = page.locator('section').last().getByRole('list').last().getByRole('listitem');
    await expect(liked).toHaveCount(4);
    const tops = await liked.evaluateAll(items =>
      items.map(item => item.getBoundingClientRect().top)
    );
    expect(new Set(tops).size).toBe(1);
    // The header lines up with them.
    const header = (await page.locator('header').boundingBox())!;
    const main = (await page.locator('main').boundingBox())!;
    expect(Math.abs(header.x - main.x)).toBeLessThan(1);
    expect(Math.abs(header.width - main.width)).toBeLessThan(1);
    await about(page).scrollIntoViewIfNeeded();
    await expect(about(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
});

/** Results with a clear answer, trucks, as on the computer above. */
async function likeTrucks(page: Page) {
  const some = (truck: boolean, count: number) =>
    cars.filter(car => (car.body === 'truck') === truck).slice(0, count);
  await withSwipes(page, [
    ...some(false, 10).map(({ id }) => ({ car: id, liked: false })),
    ...some(true, 4).map(({ id }) => ({ car: id, liked: true })),
  ]);
}

test('a phone keeps the deck to itself', async ({ page }) => {
  await page.goto('/');
  await expect(topCard(page)).toBeVisible();
  await expect(page.getByRole('complementary')).toHaveCount(0);
  await expect(page.locator('kbd').first()).toBeHidden();
});

test('a phone has what Fendr is after the results and with the credits', async ({ page }) => {
  // The narrowest phone, where the header has the least room.
  await page.setViewportSize({ width: 320, height: 568 });
  const about = page.getByRole('complementary', { name: 'About Fendr' });
  await page.goto('/');
  await likeTrucks(page);
  await about.scrollIntoViewIfNeeded();
  await expect(about.getByRole('link', { name: 'Code on GitHub' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const credits = page.getByRole('link', { name: 'About & credits' });
  const box = (await credits.boundingBox())!;
  expect(box.height).toBeLessThan(50);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await credits.click();
  await expect(about).toBeInViewport();
});

test('an address that does not exist says so, and leads to the deck', async ({ page }) => {
  await page.goto('/nope');
  await expect(page.getByRole('heading', { name: 'There’s no page here' })).toBeVisible();
  await expect(page).toHaveTitle('Page not found | Fendr');
  await expect(topCard(page)).toHaveCount(0);
  await page.getByRole('link', { name: 'Find my kind of car' }).click();
  await expect(topCard(page)).toBeVisible();
  await expect(page).toHaveTitle(/^Fendr/);
  await page.goto('/index.html');
  await expect(topCard(page)).toBeVisible();
  await page.goto('/cars/');
  await expect(page).toHaveTitle('About and photo credits | Fendr');
});

test.describe('when the other models cannot load', () => {
  // The service worker would have them saved.
  test.use({ serviceWorkers: 'block' });

  test('the results say so, and a reload brings them', async ({ page }) => {
    await page.route('**/assets/models-*.js', route => route.abort());
    await page.goto('/');
    await likeTrucks(page);
    const notice = page.getByRole('status').filter({ hasText: 'didn’t load' });
    await expect(notice).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Your kind of car' })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.unroute('**/assets/models-*.js');
    await button(page, 'Reload').click();
    await expect(page.getByText('More that fit').first()).toBeVisible();
    await expect(notice).toHaveCount(0);
  });

  test('a reload is not offered where it would lose the swipes', async ({ page }) => {
    await page.route('**/assets/models-*.js', route => route.abort());
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new Error('blocked');
      };
    });
    await page.goto('/');
    // Likes every truck and nothing else, until the results.
    const trucks = new Set(
      cars.filter(car => car.body === 'truck').map(car => `${car.make} ${car.model}`)
    );
    const results = page.getByRole('heading', { name: 'Your kind of car' });
    for (let swipe = 0; swipe < 40 && !(await results.isVisible()); swipe++) {
      const name = await topCard(page).getByRole('heading').innerText();
      const liked = [...trucks].some(truck => name.replace(/\s+/g, ' ').includes(truck));
      await page.keyboard.press(liked ? 'ArrowRight' : 'ArrowLeft');
      await page.waitForTimeout(400);
    }
    await expect(results).toBeVisible();
    await expect(page.getByText('Your browser is blocking storage')).toBeVisible();
    await expect(page.getByText('didn’t load')).toBeVisible();
    await expect(page.getByText('Your swipes are safe')).toHaveCount(0);
    await expect(button(page, 'Reload')).toHaveCount(0);
  });

  test('a shared link does not talk about swipes the visitor may not have', async ({ page }) => {
    await page.route('**/assets/models-*.js', route => route.abort());
    await page.goto('/s#ACAdAEAfAGAhAIAjAKApAMArAOAtAQA');
    await expect(page.getByText('didn’t load')).toBeVisible();
    await expect(page.getByText('Your swipes are safe')).toHaveCount(0);
    await expect(button(page, 'Reload')).toBeVisible();
  });
});
