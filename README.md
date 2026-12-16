# Fendr

Swipe on real cars to find your kind of car. Fendr is a mobile-first web app that learns which styles you like and suggests makes and models, covering cars sold new in the US since 2016.

**Status:** early. You swipe on 61 cars, and after 12 to 20 swipes Fendr names the body styles you like and suggests cars. It installs as an app and works offline. The results also list every other model that fits, out of 457. Next is trying it on a few people; see [PLAN.md](PLAN.md).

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

## Adding a car

1. Add it to `data/cars.ts`. The rules are in `src/lib/catalog.ts`.
2. Run `npm run photos`. It fails if the photo is missing from Wikimedia Commons, has no author, or its license does not allow reuse.
3. Run `npm test`.

## Adding a model to the results

The results can name models that are not in the deck. Add them to `data/models.ts`. No photo is needed. `data/nhtsa.json` holds every model NHTSA lists since 2016, and a test checks that each one is either in Fendr or left out with a reason.

## Photos

Photos come from Wikimedia Commons and are resized. Each keeps its own license, recorded with its author and source in `data/photos.json`.
