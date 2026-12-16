# Plan: Fendr, swipe to find your kind of car

## Goal

- For: anyone with a phone who is curious or starting to shop, with no sign-up
- Moves: the deck slowly narrows to the few body styles the user likes; after as few swipes as it takes, usually 12-20, the user sees the styles they like, why, and up to 10 suggested models
- Must not get worse: swiping stays instant, works offline, and suggestions never degrade with more swipes

## Scope

- Cars sold new in the US for at least one model year from 2016 on
- Public, no accounts; swipes are saved on the device

## Cut list

- Accounts and sync, because v1 works on one device
- Dealer listings, live prices and trims, because the goal is taste, not shopping
- Super-like, because it adds a gesture without helping the result much
- AI-written results, because plain scoring is free, testable, works offline and can explain itself

## Stack

- React 19, Vite, TypeScript, Tailwind, `vite-plugin-pwa`
- Cloudflare for hosting and a small API; Turso for anonymous like totals only
- The catalog is built from `data/cars.ts`, not the database
- Test: `npm test`, `npm run test:e2e` Typecheck: `npm run check` Format: `npm run format:check`

## Milestones

- [ ] M1 Live, installable page with 30 cars, photos, credits, CI and deploy
      Done when: the public URL lists 30 cars, installs on a phone and opens offline
- [x] M2 Swipe deck: drag, buttons, arrow keys, undo, saved swipes
      Done when: browser tests swipe each way, undo works, and a reload keeps progress
- [ ] M3 First taste engine and simple results, with about 60 cars, tried on 3-5 people

  How it works:
  - **Narrowing:** the deck starts with every body style, then shows fewer and fewer as likes build up, until most cards come from the user's top 2-3. A few cards from other styles stay in, and one pass never rules out a style.
  - **Steady cards:** the next two cards never change, because the next one is already on screen. Narrowing applies from the third.
  - **Held back:** once a style is leading, its best 2-3 unseen cars are kept for the results.
  - **As few swipes as possible:** results come as soon as a style is clearly ahead, never before 12 swipes. After 20, show the best answer so far, or say there is no clear pattern yet.
  - **Results:** the top 2-3 body styles, each with its best unseen cars, then the ones already liked so that a style with few cars left still looks full. "Keep swiping" sharpens them. This replaces "x of 61 cars seen" and "You've seen every car".
  - **Scoring:** each swipe can record where the card came from (deck, suggestion or random), so the test with people can be scored.

  Done when:
  - A simulated fan likes 90% of cars in their 1-3 styles and 10% of the rest. Averaged over 200 decks of the real catalog, the share of cards from their styles is higher in swipes 11-20 than in 1-10.
  - On a made-up catalog of 150 cars, that share rises again by swipe 40. The share of suggestions in their styles at 20 swipes is higher than with a random deck, and no lower at 40 and 80.
  - Half of simulated fans get results within 16 swipes, and the top style is right at least 95% of the time.
  - At most 10% of people who swipe at random get a result by 20 swipes. A first try at the rule gave 67%, so it needs to be stricter.
  - People like at least 6 of their 10 suggestions, and more than in 10 random cars mixed in unlabelled.

- [ ] M4 Like totals: "72% liked this", through a small API and Turso
      Done when: totals count each device once per car, undo corrects them, requests are rate limited, and swiping works the same with the API down
- [ ] M5 Full catalog: about 150 cars, 10-12 per body style where the US market allows
      Done when: every photo and tag has been reviewed on one page
- [ ] M6 Filters, garage, details, sharing, link previews, full offline photos, iPhone carry-over, accessibility
      Done when: swipes survive installing on a real iPhone, airplane mode works with photos, and axe finds no violations

## Decisions

- Vite + React over Astro, because the screens share saved state; trade-off: no separate HTML per page
- Catalog in the repo, because it is hand-reviewed and an outage can't block a build; trade-off: a change needs a deploy
- The best 2-3 cars per leading style are held back from the deck, because otherwise swiping uses up the good suggestions; trade-off: fewer likes while swiping
- Photos are committed, because builds must not depend on Wikimedia; trade-off: a larger repo
- Totals start at a minimum number of votes, because "100% liked this" from one person is misleading
- Dragging is hand-written, because an animation library was 39% of the JavaScript for one gesture; trade-off: more of our own code, covered by browser tests
- The first photo loads alone, then three at a time, because loading seven together made the first a second slower on slow 4G
- Photos are AVIF, because they are about half the size of WebP here; trade-off: iPhones need iOS 16.4 or later, which Tailwind already requires

## Risks

- Hand-written tags may not match real taste: M3 tests this before the catalog grows
- People may judge the photo, not the car: front three-quarter, daylight, uncluttered
- Safari deletes saved data after 7 days of use without a visit, unless the app is installed: install hint and a "taste link" backup in M6
- iPhone keeps separate storage for the installed app: carry swipes over in a cookie, tested on a real phone in M6

## Open questions

- Specs come from general knowledge and still need checking against a source; fueleconomy.gov was down on 2026-12-15
