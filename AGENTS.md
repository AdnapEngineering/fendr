# Notes for AI agents

Fendr is a mobile-first web app: swipe on real cars, get a named taste and models to look at. This file holds the rules that are easy to break. The reasons and details are in the linked docs.

## Read first

- [PLAN.md](PLAN.md): the goal, what is in and out, milestones, and every decision with its cost. Read it before proposing a change, and don't reopen a decision listed there without asking.
- [BRAND.md](BRAND.md): read it before changing anything people see, wording included.
- [README.md](README.md): how to add a car or a model, and what each command does.

## Checks

Use the Node version in `.nvmrc`. Older versions can crash the unit test report.

Run all four before opening a pull request:

```sh
npm run format:check
npm run check
npm test
npm run test:e2e
```

A browser test that times out in a full local run may only be short of CPU. Run it again alone before treating it as a bug, and say so if it passes.

## The taste engine

The scoring is in `src/lib/taste.ts` and `src/lib/deck.ts`.

- **Keep the rules general.** Never tune the engine, or add a group, to fit one person's swipes. Real testers' links are a check, not a target.
- **Test a change on several kinds of people,** not only fans of one body style. The made-up people are in `src/lib/personas.ts`.
- **Random swipers must rarely get a result:** at most 10% in the unit tests, and the target in `npm run lab` is 9%. Every new group of cars gives chance another way to win, so check this first.
- **Run `npm run lab` before and after** any engine change, and put both tables in the pull request. It uses seeds the tests don't, so a change can't pass by fitting them.
- **Don't lower a limit in a test just to make it pass.** If a limit has to move, say which one, by how much and why.
- Results are plain code that can explain itself. Don't add AI-written results.

## The cars

- Ids in `data/cars.ts` and numbers in `data/car-numbers.ts` are permanent. Saved swipes and shared links use them, so never rename, renumber or reuse one.
- `startsAt` is the cheapest version with delivery: today's, or in its last year if it is no longer sold. Check a surprising price against a second source.
- Before moving a model from `data/models.ts` into the deck, check its fuels, generation and price again. A car still on sale lists only the fuels it can be bought with today.
- A look describes what the photo shows, never the badge or the car's reputation. The rule for each look is in `src/lib/catalog.ts`.
- Photos come only from Wikimedia Commons, through `npm run photos`, which records the author and license.

## The app

- No accounts, and swipes stay on the device. A results link carries them after the `#`, which browsers don't send to a server.
- Swiping has to keep working offline.
- In `src/lib/update.ts`, the waiting version is told to take over once, when nothing is loading. Don't replace that with a page reload or repeated messages. Both were tried, and updates got stuck.

## Pull requests

- One branch per change, merged into `main` by pull request. Never commit to `main`: every merge deploys.
- Base every pull request on `main`, even when it builds on another open one.
- Update PLAN.md when a change alters a decision, a limit or a milestone.
- Stop after each milestone and report what changed, what you assumed and what you are unsure of.
