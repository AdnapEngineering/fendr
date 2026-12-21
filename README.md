# Fendr

Swipe on real cars to find your kind of car. Fendr is a mobile-first web app that learns which styles you like (a body style, a look such as sporty, or a price range) and suggests makes and models, covering cars sold new in the US since 2016.

**Try it: [fendr.adnapengineering.workers.dev](https://fendr.adnapengineering.workers.dev/)**. It works best on a phone, and there is no sign-up.

Or skip the swiping and [see a finished result](https://fendr.adnapengineering.workers.dev/s#ACAdAEAfAGAhAIAjAKApAMArAOAtAQA): someone who likes off-road SUVs and trucks.

![Three phone screens: a card for a Ford Bronco with Pass, Undo and Like buttons, results showing a taste for trucks, and the details of a Nissan Frontier](docs/screens.webp)

## How it works

- **The deck adapts.** You see one typical car of each body style, then more of what you like. Cars with a look you like, such as sporty, come up more too. Other styles still appear, so one pass never rules a style out.
- **Results come when they are clear:** after 12 to 20 swipes. If no pattern is clear, Fendr says so, tells you what stood out, and labels the few cars it shows as a guess. Six more cards can check what stood out.
- **You get a list to shop from:** up to 10 suggestions with a reason for each, then every other model that fits, out of 444. Filter them by price, seats, fuel, size and whether they are still sold new.
- **Your swipes stay on your phone.** There are no accounts. Swipes are saved in the browser, and a results link carries them in the part that browsers never send to a server.
- **It installs and works offline**, as a progressive web app.

The scoring is plain code with no AI, in `src/lib/taste.ts` and `src/lib/deck.ts`. Tests run it on simulated people and fail if it gets worse: the top style has to be right for 95% of those who like body styles, most people who like a look or a price range have to get a result by 30 swipes, and at least 85% of those results have to name it, and at most 10% of those who swipe at random may get a result.

**Built with** React 19, TypeScript, Vite, Tailwind, Vitest and Playwright, on Cloudflare. Browser tests run in Chromium and WebKit with accessibility checks, and every merge to `main` deploys.

**Status:** live, and being tested with people. Early testers often got "No clear pattern yet" because their taste crossed body styles, so results can now name a look or a price range as well. [PLAN.md](PLAN.md) covers what testing found, what's next and why Fendr works the way it does. [BRAND.md](BRAND.md) has the design rules.

## Run it

```sh
npm install
npm run dev
```

| Command                 | What it does                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `npm test`              | Unit tests, including checks on every car in the catalog                                       |
| `npm run test:e2e`      | Browser tests against the real build (run `npx playwright install chromium webkit` once first) |
| `npm run check`         | Type check                                                                                     |
| `npm run photos`        | Downloads photos for new or changed cars and records their credits                             |
| `npm run icons`         | Rebuilds the app icons from `public/icons/icon.svg`                                            |
| `npm run preview-image` | Redraws the picture shown when someone shares a link                                           |

## Testing it on people

Send someone [/test](https://fendr.adnapengineering.workers.dev/test). They swipe as usual, then rate Fendr's suggestions mixed with random cars, and send you one line of text with a link to their results. Paste the lines into `testers.txt`, which git ignores, and run `npm run testers` for the totals.

## Adding a car

1. Add it to `data/cars.ts`. The rules are in `src/lib/catalog.ts`.
2. Give it the next number in `data/car-numbers.ts`. Numbers are never reused, because shared links contain them.
3. Run `npm run photos`. It fails if the photo is missing from Wikimedia Commons, has no author, or its license does not allow reuse.
4. Run `npm test`.

## Adding a model to the results

The results can name models that are not in the deck. Add them to `data/models.ts`, and where the starting price comes from to `data/model-prices.json`. No photo is needed. `data/nhtsa.json` holds every model NHTSA lists since 2016, and a test checks that each one is either in Fendr or left out with a reason.

## Photos

Photos come from Wikimedia Commons and are resized. Each keeps its own license, recorded with its author and source in `data/photos.json` and shown on the app's About & credits page. The screenshots above include photos by Elise240SX, Alexander Migl and MercurySable99, all CC BY-SA 4.0.
