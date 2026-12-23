import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { carNumbers } from '../data/car-numbers';
import { cars } from '../data/cars';
import { models } from '../data/models';
import { encodeSwipes } from '../src/lib/share';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const card = (page: Page) => heading(page, 'Keep Fendr on your phone');

const trucks = cars.filter(car => car.body === 'truck').slice(0, 4);
const notTrucks = cars.filter(car => car.body !== 'truck');
const others = notTrucks.slice(0, 10);
/** Someone who likes trucks. */
const swipes = [
  ...others.map(({ id }) => ({ car: id, liked: false })),
  ...trucks.map(({ id }) => ({ car: id, liked: true })),
];
const code = encodeSwipes(
  swipes.map(({ car, liked }) => ({ car: { id: car, number: carNumbers[car]! }, liked }))
);

async function save(page: Page, list = swipes) {
  await page.goto('/');
  await page.evaluate(
    list =>
      localStorage.setItem(
        'fendr:swipes',
        JSON.stringify({ version: 1, seed: 1, swipes: list.map(swipe => ({ ...swipe, at: 1 })) })
      ),
    list
  );
  await page.reload();
}

/** Acts as Chrome does when it is ready to install a site. */
const offerInstall = (page: Page, outcome: 'accepted' | 'dismissed') =>
  page.evaluate(outcome => {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: () => {
        document.title = 'asked to install';
        return Promise.resolve();
      },
      userChoice: Promise.resolve({ outcome }),
    });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  }, outcome);

test('results can be shared, and the link lists the cars that fit', async ({ page }) => {
  // No share sheet, and a clipboard that can be read back.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => void (document.title = text) },
    });
  });
  await save(page);
  await expect(heading(page, 'Your kind of car')).toBeVisible();
  await expect(button(page, 'Share results')).toBeInViewport({ ratio: 1 });
  await button(page, 'Share results').click();
  await expect(page.getByText('Link copied.')).toBeVisible();
  const url = await page.title();
  expect(url).toBe(`${new URL(page.url()).origin}/s#${code}`);

  // A friend, with nothing of their own.
  await page.evaluate(() => localStorage.clear());
  await page.goto(url);
  await expect(heading(page, 'Their kind of car')).toBeVisible();
  await expect(heading(page, 'More that fit, closest first')).toBeVisible();
  await expect(page.getByText('GMC Sierra 1500')).toBeVisible();
  // One from outside the deck.
  await expect(page.getByText('GMC Canyon')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await expect(page).toHaveTitle('Shared results | Fendr');
  await page.getByRole('link', { name: 'Find my kind of car' }).click();
  await expect(page.getByTestId('top-card')).toBeVisible();
  // A new page is named and takes focus, as it would if the browser had loaded it.
  await expect(page).toHaveTitle('Fendr: find your kind of car');
  await expect(page.locator('main')).toBeFocused();
});

test('a link from someone whose taste is a look names the look, across body styles', async ({
  page,
}) => {
  // One sporty car of each body style liked, and cars without that look passed.
  const styles = new Set<string>();
  const sporty = cars.filter(
    car => car.traits.includes('sporty') && !styles.has(car.body) && styles.add(car.body)
  );
  const plain = cars.filter(car => !car.traits.includes('sporty')).filter((_, i) => i % 3 === 0);
  const look = [
    ...plain.slice(0, 13).map(car => ({ car, liked: false })),
    ...sporty.map(car => ({ car, liked: true })),
  ];
  await page.goto(
    `/s#${encodeSwipes(look.map(({ car, liked }) => ({ car: { id: car.id, number: carNumbers[car.id]! }, liked })))}`
  );
  await expect(heading(page, 'Their kind of car')).toBeVisible();
  await expect(
    page.getByText(`They liked ${sporty.length} of ${sporty.length} sporty cars.`)
  ).toBeVisible();
  const section = page.locator('section', {
    has: page.getByRole('heading', { level: 2, name: 'Sporty' }),
  });
  await expect(section).toBeVisible();
  // Suggestions are sporty, from more than one body style.
  const bodies = new Set<string>();
  for (const name of await section.getByRole('listitem').getByRole('heading').allTextContents()) {
    const car = cars.find(each => `${each.make} ${each.model}` === name)!;
    expect(car.traits, name).toContain('sporty');
    bodies.add(car.body);
  }
  expect(bodies.size).toBeGreaterThan(1);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('a link can be continued, but asks before replacing swipes', async ({ page }) => {
  await save(page, swipes.slice(0, 2));
  await page.goto(`/s#${code}`);
  await button(page, 'These are mine: continue').click();
  // A yes to one link is not a yes to the next one in the same tab.
  const other = encodeSwipes(
    swipes
      .slice(0, 3)
      .map(({ car }) => ({ car: { id: car, number: carNumbers[car]! }, liked: true }))
  );
  await page.evaluate(hash => void (location.hash = hash), other);
  await expect(button(page, 'These are mine: continue')).toBeVisible();
  await page.evaluate(hash => void (location.hash = hash), code);
  // Nor is a double tap.
  await button(page, 'These are mine: continue').dblclick();
  await page.waitForTimeout(600);
  await button(page, 'Replace my 2 swipes').click();
  await expect(heading(page, 'Your kind of car')).toBeInViewport();
  await page.reload();
  await expect(heading(page, 'Your kind of car')).toBeVisible();
});

test('a broken link says so', async ({ page }) => {
  await page.goto('/s#not a link');
  await expect(heading(page, 'This link doesn’t work')).toBeVisible();
});

test.describe('installing with a button', () => {
  test.beforeEach(({ browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium offers to install');
  });

  test('is offered with the results, never on the deck', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('top-card')).toBeVisible();
    expect(await offerInstall(page, 'accepted')).toBe(true);
    await expect(card(page)).toHaveCount(0);
    await expect(button(page, 'Install')).toHaveCount(0);

    await save(page);
    await offerInstall(page, 'accepted');
    await expect(card(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole('main').getByRole('button', { name: 'Install' }).click();
    await expect(page).toHaveTitle('asked to install');
    await expect(card(page)).toHaveCount(0);
    await expect(button(page, 'Install')).toHaveCount(0);
  });

  test('stays away after "Not now", except for the link at the top', async ({ page }) => {
    await save(page);
    await offerInstall(page, 'dismissed');
    await button(page, 'Not now').click();
    await expect(card(page)).toHaveCount(0);
    await page.reload();
    await offerInstall(page, 'dismissed');
    await expect(button(page, 'Install')).toHaveCount(1);
    await expect(card(page)).toHaveCount(0);
    await button(page, 'Install').click();
    await expect(page).toHaveTitle('asked to install');
  });
});

test.describe('installing on an iPhone', () => {
  test.beforeEach(({ browserName }) => {
    test.skip(browserName !== 'webkit', 'Runs with an iPhone’s browser name');
  });

  test('shows the steps, and the link at the top brings them back', async ({ page }) => {
    await save(page);
    await expect(page.getByText('Choose Add to Home Screen.')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await button(page, 'Not now').click();
    await page.reload();
    await expect(heading(page, 'Your kind of car')).toBeVisible();
    await expect(card(page)).toHaveCount(0);
    await button(page, 'Install').click();
    await expect(card(page)).toBeInViewport();
  });

  test('is not offered to someone who liked nothing', async ({ page }) => {
    await save(
      page,
      cars.slice(0, 20).map(({ id }) => ({ car: id, liked: false }))
    );
    await expect(heading(page, 'Nothing yet')).toBeVisible();
    await expect(button(page, 'Install')).toHaveCount(0);
  });

  test('the installed app starts by taking in a link', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await page.goto('/');
    await page.getByRole('link', { name: 'Bring my likes' }).click();
    await page.getByLabel('Your link').fill('https://example.com/');
    await button(page, 'Bring them over').click();
    await expect(page.getByRole('alert')).toContainText('isn’t a Fendr results link');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByLabel('Your link').fill(`https://example.com/s#${code}`);
    await button(page, 'Bring them over').click();
    await expect(heading(page, 'Your kind of car')).toBeVisible();
    await expect(card(page)).toHaveCount(0);
  });
});

test('SUVs named with other styles are one line on the sign', async ({ page }) => {
  const some = (count: number, ...bodies: string[]) =>
    bodies.flatMap(body => cars.filter(car => car.body === body).slice(0, count));
  const passed = some(1, 'truck', 'hatchback', 'wagon', 'coupe', 'convertible', 'minivan');
  const liked = some(3, 'large-suv', 'compact-suv', 'off-road-suv', 'sedan');
  await save(page, [
    ...passed.map(({ id }) => ({ car: id, liked: false })),
    ...liked.map(({ id }) => ({ car: id, liked: true })),
  ]);
  await expect(heading(page, 'Your kind of car')).toBeVisible();
  await expect(page.getByText('You liked 9 of 9 SUVs and 3 of 3 sedans.')).toBeVisible();
  await expect(page.locator('.guide-sign').getByRole('term')).toHaveText(['SUV', 'Sedan']);
  // Each kind still has its own section to browse.
  await expect(heading(page, 'Off-road SUV')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('with no clear pattern, a few cars are still suggested, as a guess', async ({ page }) => {
  // One car of each body style, every other one liked.
  const styles = new Set<string>();
  const mixed = cars
    .filter(car => !styles.has(car.body) && styles.add(car.body))
    .map((car, i) => ({ car: car.id, liked: i % 2 === 0 }));
  const rest = cars.filter(car => !mixed.some(each => each.car === car.id)).slice(0, 10);
  await save(page, [...mixed, ...rest.map((car, i) => ({ car: car.id, liked: i % 2 === 0 }))]);
  await expect(page.getByText('That’s a hint, not a clear pattern yet.')).toBeVisible();
  const guess = page.locator('section', { has: heading(page, 'Our best guess so far') });
  await expect(guess.getByRole('listitem')).toHaveCount(4);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('with no clear pattern, it still says what stood out', async ({ page }) => {
  // Someone with two separate tastes: all the sporty cars, and most of the rugged ones.
  const has = (car: (typeof cars)[number], trait: string) =>
    (car.traits as string[]).includes(trait);
  const sporty = cars.filter(car => has(car, 'sporty') && !has(car, 'rugged')).slice(0, 5);
  const rugged = cars.filter(car => has(car, 'rugged') && !has(car, 'sporty')).slice(0, 8);
  const plain = cars.filter(car => !has(car, 'sporty') && !has(car, 'rugged')).slice(0, 7);
  const passed = new Set([...rugged.slice(5), ...plain]);
  // Mixed together, because a run of likes would look like a pattern on the way.
  const order = [...plain, ...rugged, ...sporty].map((car, i) => ({ car, at: (i * 7) % 20 }));
  await save(
    page,
    order.sort((a, b) => a.at - b.at).map(({ car }) => ({ car: car.id, liked: !passed.has(car) }))
  );
  await expect(heading(page, 'You liked 5 of 5 sporty cars')).toBeVisible();
  await expect(
    page.getByText('You also liked 5 of 8 rugged cars. That’s a hint, not a clear pattern yet.')
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test.describe('checking what stood out', () => {
  // The third tester's swipes, in order: all 4 full-size trucks and none of the 3 midsize ones, with
  // no clear pattern. "+" is a like.
  const third = (
    '+ford-f-150 -honda-cr-v -toyota-gr86 -tesla-model-3 +kia-telluride -honda-odyssey ' +
    '+toyota-crown-signia -ford-mustang-convertible -jeep-wrangler -volkswagen-golf-gti ' +
    '+gmc-sierra-1500 -toyota-grand-highlander -jeep-gladiator +chevrolet-silverado-1500 ' +
    '+volvo-xc90 +toyota-tundra -bmw-4-series-convertible -volvo-v90-cross-country ' +
    '-toyota-tacoma -ford-ranger'
  )
    .split(' ')
    .map(swipe => ({ car: swipe.slice(1), liked: swipe[0] === '+' }));

  test.beforeEach(async ({ page }) => {
    await save(page, third);
    await expect(heading(page, 'You liked 4 of 4 full-size trucks')).toBeVisible();
    await expect(
      page.getByText('That’s a hint, not a clear pattern yet. Another 6 cards can check it.')
    ).toBeVisible();
    await button(page, 'Check with 6 more').click();
    await expect(page.getByText('20 of 26 swipes, 7 liked')).toBeVisible();
  });

  test('names it when six more cards bear it out', async ({ page }) => {
    for (let n = 0; n < 6; n++) await page.keyboard.press('ArrowLeft');
    await expect(heading(page, 'Your kind of car')).toBeVisible();
    await expect(page.getByText('You liked 4 of 4 full-size trucks.')).toBeVisible();
    await expect(heading(page, 'Full-size truck')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test('says so when they do not', async ({ page }) => {
    for (let n = 0; n < 6; n++) await page.keyboard.press('ArrowRight');
    await expect(heading(page, 'Your kind of car')).toHaveCount(0);
    await expect(page.getByText('The 6 extra cards didn’t settle it.')).toBeVisible();
    await expect(button(page, 'Keep swiping')).toBeVisible();
  });
});

test('testers rate a mixed round before their results, apart from their own swipes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => void (document.title = text) },
    });
  });
  // One pass in every other body style, so that the trucks to come stand out.
  const oneOfEach = [...new Map(notTrucks.map(car => [car.body, car])).values()].map(({ id }) => ({
    car: id,
    liked: false,
  }));
  await save(page);
  await page.evaluate(
    list =>
      localStorage.setItem(
        'fendr:test-swipes',
        JSON.stringify({ version: 1, seed: 1, swipes: list.map(swipe => ({ ...swipe, at: 1 })) })
      ),
    oneOfEach
  );
  await page.goto('/test');
  // The last few swipes are made here, and no result shows before the second round.
  await expect(page.getByTestId('top-card')).toBeVisible();
  for (let n = 0; n < 12 && !(await heading(page, 'Thanks. One more round.').count()); n++) {
    const body = await page.getByTestId('top-card').locator('p').first().textContent();
    await button(page, body!.includes('Truck') ? 'Like' : 'Pass').click();
    await page.waitForTimeout(350);
  }
  await expect(heading(page, 'Thanks. One more round.')).toBeVisible();
  await expect(heading(page, 'Your kind of car')).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await button(page, 'Show me the cars').click();
  await expect(page.locator('main')).toBeFocused();
  // Looking at the credits leads back here, not to their own deck.
  await page.getByRole('link', { name: 'About & credits' }).click();
  await page.getByRole('link', { name: 'Back to swiping' }).click();
  await expect(page).toHaveURL(/\/test$/);
  await button(page, 'Show me the cars').click();

  await button(page, 'Like').click();
  await expect(page.getByText(/^Car 2 of \d+, then your results$/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/^Car 2 of \d+, then your results$/)).toBeVisible();
  await button(page, 'Undo').click();
  await expect(page.getByText(/^Car 1 of \d+, then your results$/)).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  // The round is the one that was saved, whatever this version would deal. This one lost a car.
  const total = await page.evaluate(() => {
    const round = JSON.parse(localStorage.getItem('fendr:test-round')!);
    round.cars.push('a-car-we-removed');
    localStorage.setItem('fendr:test-round', JSON.stringify(round));
    return round.cars.length - 1;
  });
  await page.reload();
  await button(page, 'Show me the cars').click();
  await expect(page.getByText(`Car 1 of ${total}, then your results`)).toBeVisible();
  const tab = await page.context().newPage();
  await tab.goto('/test');
  await expect(heading(tab, 'Thanks. One more round.')).toBeVisible();
  for (let n = 0; n < 25 && (await page.getByTestId('top-card').count()); n++) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(50);
  }
  await expect(heading(page, 'That’s everything')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await button(page, 'Send my answers').click();
  await expect(page.getByText('Answers copied.')).toBeVisible();
  expect(await page.title()).toMatch(
    /^Fendr test: result \w+ after \d+ swipes, liked (\d+) of \1 suggestions and 10 of 10 random cars\. http.+\/s#[\w-]+$/
  );

  // Another tab follows along, and starting again there leaves nothing behind.
  await expect(heading(tab, 'That’s everything')).toBeVisible();
  await page.getByRole('link', { name: 'See my results' }).click();
  await expect(heading(page, 'Their kind of car')).toBeVisible();

  // Their own swipes are as they were.
  const own = await page.evaluate(() => JSON.parse(localStorage.getItem('fendr:swipes')!).swipes);
  expect(own).toHaveLength(swipes.length);

  await button(tab, 'Test again').click();
  await tab.waitForTimeout(600); // Sooner would be a double tap.
  await button(tab, 'Erase this test and start again').click();
  await expect(tab.getByTestId('top-card')).toBeVisible();
  await expect(tab.locator('main')).toBeFocused();
  // Nor does the first tab bring the old test back.
  await page.goBack();
  await expect(page.getByTestId('top-card')).toBeVisible();
  expect(await tab.evaluate(() => localStorage.getItem('fendr:test-round'))).toBeNull();
});

test.describe('the filters', () => {
  const names = (page: Page) => page.locator('section').getByRole('listitem').allTextContents();
  const filter = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true });
  const all = [...cars, ...models];
  const carOf = (text: string) =>
    all
      .filter(car => text.startsWith(`${car.make} ${car.model}`))
      // The longest name, because "Ranger" also starts with "Range".
      .sort((a, b) => b.model.length - a.model.length)[0]!;

  test('narrow the suggestions, are remembered, and leave the taste alone', async ({ page }) => {
    await save(page);
    await expect(filter(page, 'Price')).toHaveValue('');
    await expect(heading(page, 'More that fit, closest first')).toBeVisible();
    const line = page.getByText('You liked 4 of 4 trucks.');
    await expect(line).toBeVisible();
    const liked = trucks.map(car => `${car.make} ${car.model}`);

    await filter(page, 'Price').selectOption('$45k to $70k');
    await filter(page, 'Runs on').selectOption('Electric');
    const shown = (await names(page)).filter(text => !liked.some(name => text.startsWith(name)));
    expect(shown.length).toBeGreaterThan(0);
    for (const text of shown) {
      expect(carOf(text), text).toMatchObject({ body: 'truck', price: 3 });
      expect(carOf(text).fuels, text).toContain('electric');
    }
    await expect(line).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.reload();
    await expect(filter(page, 'Price')).toHaveValue('45-70');
    await expect(filter(page, 'Runs on')).toHaveValue('electric');
    // Someone else's results are not filtered by it, and filtering them changes nothing here.
    await page.goto(`/s#${code}`);
    await expect(filter(page, 'Price')).toHaveValue('');
    await filter(page, 'Price').selectOption('Under $30k');
    // Nor does a choice on one link carry over to the next in the same tab.
    const other = encodeSwipes(
      swipes
        .slice(1)
        .map(({ car, liked }) => ({ car: { id: car, number: carNumbers[car]! }, liked }))
    );
    await page.evaluate(hash => void (location.hash = hash), other);
    await expect(filter(page, 'Price')).toHaveValue('');
    await page.goto('/');
    await expect(filter(page, 'Price')).toHaveValue('45-70');
    await button(page, 'Clear filters').click();
    await expect(filter(page, 'Price')).toHaveValue('');
    await expect(filter(page, 'Runs on')).toHaveValue('');
    // The button is gone, and focus has somewhere to be.
    await expect(button(page, 'Clear filters')).toHaveCount(0);
    await expect(filter(page, 'Price')).toBeFocused();
    await expect.poll(async () => (await names(page)).join()).toContain('GMC Canyon');
  });

  test('fit the narrowest phone, however long the choice', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await save(page);
    await filter(page, 'Runs on').selectOption('Plug-in hybrid');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    for (const select of await page.getByRole('combobox').all()) {
      expect((await select.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('say so when nothing fits', async ({ page }) => {
    // Every truck under $30k is already liked.
    const cheap = cars.filter(car => car.body === 'truck' && car.price === 1);
    const dearer = cars.filter(car => car.body === 'truck' && car.price !== 1).slice(0, 3);
    await save(page, [
      ...others.map(({ id }) => ({ car: id, liked: false })),
      ...[...cheap, ...dearer].map(({ id }) => ({ car: id, liked: true })),
    ]);
    await filter(page, 'Price').selectOption('Under $30k');
    await expect(page.getByText('Nothing more here with those filters.')).toBeVisible();
    await expect(heading(page, 'Already liked')).toBeVisible();
  });

  test.describe('without the other models', () => {
    // The service worker could have them saved.
    test.use({ serviceWorkers: 'block' });
    test('still say so when the other models can’t load', async ({ page }) => {
      await page.route(/\/models-[^/]*\.js$/, route => route.abort());
      await save(page);
      // The only truck under $30k is already liked.
      await filter(page, 'Price').selectOption('Under $30k');
      await expect(page.getByText('Nothing more here with those filters.')).toBeVisible();
      await expect(page.getByText('The list of other models that fit didn’t load.')).toBeVisible();
    });
  });

  test('are not mentioned where there is nothing to filter', async ({ page }) => {
    await save(
      page,
      cars.slice(0, 20).map(({ id }) => ({ car: id, liked: false }))
    );
    await page.evaluate(() => localStorage.setItem('fendr:filters', '{"price":"to-30"}'));
    await page.reload();
    await expect(heading(page, 'Nothing yet')).toBeVisible();
    await page.waitForTimeout(500); // The models load first.
    await expect(page.getByText(/cars? fits?$/)).toHaveCount(0);
    await expect(page.getByRole('combobox')).toHaveCount(0);
  });

  test('work on a guess too, and never hide themselves', async ({ page }) => {
    const styles = new Set<string>();
    const mixed = cars.filter(car => !styles.has(car.body) && styles.add(car.body));
    // Every car over $70k is swiped on already, so there is none left to guess.
    const rest = cars.filter(car => !mixed.includes(car) && car.price === 4);
    await save(
      page,
      [...mixed, ...rest].map(({ id }, i) => ({ car: id, liked: i % 2 === 0 }))
    );
    await expect(heading(page, 'No clear pattern yet')).toBeVisible();
    await filter(page, 'Price').selectOption('Over $70k');
    await expect(page.getByText('Nothing to guess with those filters.')).toBeVisible();
    await filter(page, 'Price').selectOption('Any price');
    const guess = page.locator('section', { has: heading(page, 'Our best guess so far') });
    await expect(guess.getByRole('listitem')).toHaveCount(4);
  });
});

test('the results say what the looks someone liked say about them', async ({ page }) => {
  await save(page);
  const section = page.locator('section', { has: heading(page, 'Your car personality') });
  await expect(section.getByText('The Straight Shooter')).toBeVisible();
  await expect(section.getByText('Boxy', { exact: true })).toBeVisible();
  await page.goto(`/s#${code}`);
  await expect(heading(page, 'Their car personality')).toBeVisible();
});
