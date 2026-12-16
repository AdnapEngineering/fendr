# Plan: Fendr, swipe to find your kind of car

## Goal

- For: anyone with a phone who is curious or starting to shop, with no sign-up
- Moves: the deck slowly narrows to the few body styles the user likes; after as few swipes as it takes, usually 12-20, the user sees the styles they like, why, up to 10 best matches, and every other model that fits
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
- The catalog is built from files in the repo, not the database: `data/cars.ts` for the deck, and `data/models.ts` for the other models the results can name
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
  - **Full model list:** every mainstream model sold new in the US from 2016 on, whether or not it is in the deck. Each has the same details and traits as a deck car, so both are scored the same way. A photo is optional.
  - **Results:** the top 2-3 body styles. First the best matches, up to 10 in all, with photos and a reason for each. Then, under each style, every other model that fits, closest first, including ones that were never in the deck. Cars already liked are marked, and passed ones are left out. "Keep swiping" sharpens them. This replaces "x of 61 cars seen" and "You've seen every car".
  - **What fits:** the right body style, then ranked by size, price and traits, so someone who likes compact SUVs gets an order and not a wall of names.
  - **Brands before testing:** nine less typical cars made way for common ones, such as the Toyota RAV4 and Chevrolet Silverado, before trying it on people. They moved to the full model list. The first card of each body style is now a typical one, so the first answer is about the style.
  - **Scoring:** each swipe can record where the card came from (deck, suggestion or random), so the test with people can be scored.

  Done when:
  - A simulated fan likes 90% of cars in their 1-3 styles and 10% of the rest. Averaged over 200 decks of the real catalog, the share of cards from their styles is higher in swipes 11-20 than in 1-10.
  - On a made-up catalog of 150 cars, that share rises again in swipes 21-30 for people who like 2-3 styles. Someone who likes one style has seen most of its 15 cars by then. The share of suggestions in their styles at 20 swipes is higher than with a random deck, and no lower at 40 and 80.
  - Half of simulated fans get results within 16 swipes, and the top style is right at least 95% of the time.
  - At most 10% of people who swipe at random get a result by 20 swipes, whatever share of cars they like.
  - Every deck car is in the full list, and a test compares the list with NHTSA's models by make and year, so each one missing is either added or left out with a reason. Exotics, commercial vans and heavy-duty versions are left out.
  - Someone who likes trucks sees every truck in the full list that they did not pass on.
  - People like at least 6 of their 10 suggestions, and more than in 10 random cars mixed in unlabelled.

- [ ] M4 Like totals: "72% liked this", through a small API and Turso
      Done when: totals count each device once per car, undo corrects them, requests are rate limited, and swiping works the same with the API down
- [ ] M5 Full deck: about 150 cars, 10-12 per body style where the US market allows, with every major brand represented
      Done when: every photo and tag has been reviewed on one page, and a test fails if a major brand sells a main body style (compact SUV, large SUV, truck, sedan) and has no car of it in the deck. It works from the full model list, and any exception is written down with a reason.
- [ ] M6 Filters and garage. Done early: car details, share links, link previews, the install offer, and carrying swipes to the installed iPhone app by pasting a link
      Done when: swipes survive installing on a real iPhone, airplane mode works on a real phone, and axe finds no violations

## Decisions

- Vite + React over Astro, because the screens share saved state; trade-off: no separate HTML per page
- Catalog in the repo, because it is hand-reviewed and an outage can't block a build; trade-off: a change needs a deploy
- The best 2-3 cars per leading style are held back from the deck, because otherwise swiping uses up the good suggestions; trade-off: fewer likes while swiping
- The deck has no car that starts over $65k with delivery, because most people here would not buy one; trade-off: fewer luxury and electric cars. The full model list still has them
- A results link carries the swipes after the "#", because browsers never send that part to a server; trade-off: no way to take one back. Each car is a permanent number in `data/car-numbers.ts`, two letters in the link, so 20 swipes make a link of about 85 characters
- Installing is offered only with the results, because before that there is nothing to keep; trade-off: people who never finish never see it
- Cards show three facts: years, price and what it runs on. Seats are in the details, because more on the card slows the swiping; no transmission, because nearly every car would say automatic
- A car still sold lists only the fuels it can be bought new with today, because people read it as a choice they have
- Not every photo is saved for offline, because most people see 12-20 cars; trade-off: a car first seen offline shows its silhouette
- The deck and the full model list are separate, because swiping needs good photos but results should not miss a model for lack of one; trade-off: details for hundreds of models to write and check
- Photos are committed, because builds must not depend on Wikimedia; trade-off: a larger repo
- Totals start at a minimum number of votes, because "100% liked this" from one person is misleading
- Dragging is hand-written, because an animation library was 39% of the JavaScript for one gesture; trade-off: more of our own code, covered by browser tests
- The first photo loads alone, then three at a time, because loading seven together made the first a second slower on slow 4G
- Photos are AVIF, because they are about half the size of WebP here; trade-off: iPhones need iOS 16.4 or later, which Tailwind already requires

## Risks

- Hand-written tags may not match real taste: M3 tests this before the catalog grows
- Brand coverage can tilt the deck toward SUVs and sedans, which most brands sell: score each style by its share of likes, not its count
- People may judge the photo, not the car: front three-quarter, daylight, uncluttered
- Safari deletes saved data after 7 days of use without a visit, unless the app is installed: the results offer to install, and a results link is a backup
- iPhone keeps separate storage for the installed app: swipes come over by pasting a results link; still to be tried on a real phone

## Open questions

- Which brands count as major? Suggested: the 20 that sell the most in the US
- Deck cars are checked against the sources in `data/sources.json`, but for the models outside the deck only names and years are checked, against NHTSA's list. Their prices, fuels, body styles and traits come from general knowledge. EPA data could check the fuels; fueleconomy.gov was down on 2026-12-16, and web.archive.org has a copy
