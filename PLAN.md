# Plan: Fendr, swipe to find your kind of car

## Goal

- For: anyone with a phone who is curious or starting to shop, with no sign-up
- Moves: the deck slowly narrows to the few body styles the user likes; after as few swipes as it takes, usually 12-20, the user sees what they like (body styles, or a look such as "sporty", or a price range), why, up to 10 best matches, and every other model that fits
- Must not get worse: swiping stays instant, works offline, and suggestions never degrade with more swipes

## Scope

- Cars sold new in the US for at least one model year from 2016 on
- Public, no accounts; swipes are saved on the device
- Left out: models few people could buy even new, such as the Hyundai Nexo and VinFast VF 9, and ones hardly on sale yet. `data/nhtsa.json` has the reasons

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

  State (2026-12-17): built and tried on people. Testers often reached "No clear pattern yet", several times in a row, because their taste crossed body styles. Results can now name a trait or a price (#25). The no-pattern screen now shows a guess, the deck leans toward liked traits, and `/test` scores the suggestions with people. Still open: no tester numbers are recorded yet, and M3 is done only when they are (see "Next, from testing" below).

  How it works:
  - **Narrowing:** the deck starts with every body style, then shows fewer and fewer as likes build up, until most cards come from the user's top 2-3. A few cards from other styles stay in, and one pass never rules out a style.
  - **Leaning:** within a body style, cars that fit the answers so far come up more often, so someone who likes sporty cars sees more of them in every style.
  - **Steady cards:** the next two cards never change, because the next one is already on screen. Narrowing applies from the third.
  - **Held back:** once a style is leading, its best 2-3 unseen cars are kept for the results.
  - **As few swipes as possible:** results come as soon as a pattern is clearly ahead, never before 12 swipes. After 20, show the best answer so far, or say there is no clear pattern yet and show the four closest cars, labeled as a guess.
  - **Patterns beyond body style:** a pattern can be 1-3 body styles, 1-2 traits (such as sporty or rugged), or 1-2 neighboring price ranges. The one that clears its bar by the most wins, and the most recent clear one is shown. Traits and prices have a higher bar (2.5 more) only to count, not to compare, because there are more of them for chance to fit; body style isn't favored just because it is checked first. Added after testing with people (2026-12-17).
  - **Full model list:** every mainstream model sold new in the US from 2016 on, whether or not it is in the deck. Each has the same details and traits as a deck car, so both are scored the same way. A photo is optional.
  - **Results:** the top 1-3 body styles, or 1-2 traits, or 1-2 price ranges. First the best matches, up to 10 in all, with photos and a reason for each. Then, under each group, every other model that fits, closest first, including ones that were never in the deck. Cars already liked are marked, and passed ones are left out. "Keep swiping" sharpens them. This replaces "x of 61 cars seen" and "You've seen every car".
  - **What fits:** the right body style (or trait, or price), then ranked by size, price and traits, so someone who likes compact SUVs gets an order and not a wall of names. A car in two groups, such as one both sporty and sleek, shows only under the first.
  - **Signs:** a body style gets its silhouette on the sign and in its heading; a trait or a price is words only, because silhouettes are body shapes.
  - **Brands before testing:** nine less typical cars made way for common ones, such as the Toyota RAV4 and Chevrolet Silverado, before trying it on people. They moved to the full model list. The first card of each body style is now a typical one, so the first answer is about the style.
  - **The test with people:** send someone `/test`. They swipe as usual, then rate the suggestions mixed with 10 random unseen cars, and see their results only after that, so nothing gives away which is which. It is kept apart from their own swipes, and nothing leaves the phone until they send the answers back as one line of text. `npm run testers` adds up the lines pasted into `testers.txt`, with guesses apart from suggestions that came from a clear pattern. A round is saved when it starts, so a deploy midway doesn't change it.

  Done when:
  - A simulated fan likes 90% of cars in their 1-3 styles and 10% of the rest. Averaged over 200 decks of the real catalog, the share of cards from their styles is higher in swipes 11-20 than in 1-10.
  - On a made-up catalog of 150 cars, that share rises again in swipes 21-30 for people who like 2-3 styles. Someone who likes one style has seen most of its 15 cars by then. The share of suggestions in their styles at 20 swipes is higher than with a random deck, and no lower at 40 and 80.
  - Half of simulated fans get results within 16 swipes, and the top style is right at least 95% of the time.
  - At most 10% of people who swipe at random get a result by 20 swipes, whatever share of cars they like.
  - Every deck car is in the full list, and a test compares the list with NHTSA's models by make and year, so each one missing is either added or left out with a reason. Exotics, commercial vans and heavy-duty versions are left out.
  - Someone who likes trucks sees every truck in the full list that they did not pass on.
  - People like at least 6 of their 10 suggestions, and more than in 10 random cars mixed in unlabelled.
  - Simulated people whose taste crosses body styles get results: of 200 each, one-trait fans at least 50% by 20 swipes and 70% by 30; either-of-two-traits fans 40% and 60%; one-price fans 40% and 70%. At least 85% of those results name the trait or price they like, not only a body style that goes with it. Measured 2026-12-17: 57/78%, 47/69%, 50/78%, named right 80-92%.
  - Random swipers stay at most 10% by 20 swipes with traits and prices counted. Measured: at most 10.0%, at a like rate of 0.5, nearly all of it body-style results that were there before. This limit is at its edge.

  Next, from testing (2026-12-17):
  1. [x] Reproduce testers' no-pattern results with simulated trait and price fans (#23)
  2. [x] Results can name a trait or a price range (#25)
  3. [x] Never end on an empty screen: with no pattern, still show the cars they liked and the scorer's best few suggestions, labeled as a guess
  4. [ ] Record each tester's result kind and how many reached "No clear pattern yet" by 20 swipes. `/test` and `npm run testers` collect it; it needs 3-5 people. Suggested target: at most 1 in 3 with no clear pattern
  5. [x] Deal the deck by liked traits too. Measured 2026-12-18 on 1000 simulated fans of one trait: their trait is on 47% of cards in swipes 11-20, up from 40%, and 61% get results by 20 swipes, up from 58%. Random swipers are no more often fooled. Trade-off: about 1.5 points fewer suggestions with their trait, because swiping uses up some of the best ones
  6. [x] Clearer traits, and suggestions by actual price. Measured 2026-12-18 on 1000 simulated people each: of those who like either of two traits, 60% get results by 20 swipes, up from 48%; of those who like cars near one price, 67% of what they are shown is near it, up from 59%. Body-style fans and random swipers are unchanged. These people like the traits as written, so only real testers can show whether the traits are right

- [ ] M4 Like totals: "72% liked this", through a small API and Turso
      Done when: totals count each device once per car, undo corrects them, requests are rate limited, and swiping works the same with the API down
- [ ] M5 Full deck: about 150 cars, 10-12 per body style where the US market allows, with every major brand represented
      Done when: every photo and tag has been reviewed on one page, and a test fails if a major brand sells a main body style (compact SUV, large SUV, truck, sedan) and has no car of it in the deck. It works from the full model list, and any exception is written down with a reason.
      State (2026-12-19): 127 cars. Added 16 that sell well in the US and were missing, among them the first SUVs from Mazda, Volkswagen, BMW, Mercedes-Benz, Audi and Acura, and the Chevrolet Bolt EV, an electric hatchback under $30k. The Mercedes-Benz Metris, Chrysler Voyager and Volkswagen Golf Alltrack went back to the full model list, because few people would choose between them and the cars they resemble. The first card of each body style now comes from 32 typical cars, with electric and luxury ones among them, and only one is no longer sold new. On 2026-12-18 there were 114 cars, with the Cadillac Escalade and Rivian R1T added last. Added the best sellers of each body style that were missing, and ten for variety: Cadillac Lyriq, Fiat 124 Spider, Fiat 500, Ford Flex, Genesis G70, Hyundai Ioniq 6, Hyundai Santa Cruz, Jeep Gladiator, Volkswagen Golf Alltrack and Volvo V90 Cross Country. Every price and body style in the deck was checked again, mostly against Car and Driver. The brand test is not written yet.
- [ ] M6 Filters and garage. Done early: a price filter on the results, car details, share links, link previews, the install offer, and carrying swipes to the installed iPhone app by pasting a link
      Done when: swipes survive installing on a real iPhone, airplane mode works on a real phone, and axe finds no violations

## Decisions

- Vite + React over Astro, because the screens share saved state; trade-off: no separate HTML per page
- Catalog in the repo, because it is hand-reviewed and an outage can't block a build; trade-off: a change needs a deploy
- The best 2-3 cars per leading style are held back from the deck, because otherwise swiping uses up the good suggestions; trade-off: fewer likes while swiping
- The deck has no car that starts over $65k with delivery, because most people here would not buy one; trade-off: fewer luxury and electric cars. The full model list still has them. Exceptions, asked for on 2026-12-18: cars among the ten best sellers of their body style, such as the Chevrolet Corvette and Porsche 911, because few coupes and convertibles are sold; the Cadillac Escalade and Rivian R1T, so that the deck has an expensive large SUV and truck; and the Volvo V90 Cross Country, because few wagons are
- The deck has the ten best sellers of each body style in 2025, where ten are sold and counted, by GoodCarBadCar's full-year figures sorted into Fendr's body styles. Three gaps in the data: wagons have almost no published figures, so theirs were picked for variety; only seven minivans had sales that year; and sales of a coupe and its convertible are counted together, so the convertible ranking is partly a guess
- A results link carries the swipes after the "#", because browsers never send that part to a server; trade-off: no way to take one back. Each car is a permanent number in `data/car-numbers.ts`, two letters in the link, so 20 swipes make a link of about 85 characters. The numbers above 100 changed once, on 2026-12-19, before Fendr was promoted, so an older link with one of those cars shows another car
- A deck car shows where it starts, to the hundred and with delivery, such as "$41,600", because a range hid that a car was near the top of it. Its range always follows from that price. So do the models outside the deck; trade-off: 444 prices to keep up to date
- Price is filtered in the results, never in the deck, because only 26 of the 127 deck cars start under $30k, too few to learn a taste from; trade-off: people still swipe on cars they would not pay for. It changes what is suggested, not the taste, and `/test` scores unfiltered suggestions
- Installing is offered only with the results, because before that there is nothing to keep; trade-off: people who never finish never see it
- Cards show three facts: years, price and what it runs on. Seats are in the details, because more on the card slows the swiping; no transmission, because nearly every car would say automatic
- The Tesla Model S and Audi A5 are sedans here, although Car and Driver calls them hatchbacks, because US shoppers think of them as sedans
- A car still sold lists only the fuels it can be bought new with today, because people read it as a choice they have
- Not every photo is saved for offline, because most people see 12-20 cars; trade-off: a car first seen offline shows its silhouette
- The deck and the full model list are separate, because swiping needs good photos but results should not miss a model for lack of one; trade-off: details for hundreds of models to write and check
- Photos are committed, because builds must not depend on Wikimedia; trade-off: a larger repo
- Totals start at a minimum number of votes, because "100% liked this" from one person is misleading
- Dragging is hand-written, because an animation library was 39% of the JavaScript for one gesture; trade-off: more of our own code, covered by browser tests
- The first photo loads alone, then three at a time, because loading seven together made the first a second slower on slow 4G
- A trait or a price can be the result, not only a body style, because testers' tastes crossed body styles; trade-off: more patterns for chance to fit, so they need a higher bar, and trait fans still sometimes get a body style that goes with their trait
- Photos are AVIF, because they are about half the size of WebP here; trade-off: iPhones need iOS 16.4 or later, which Tailwind already requires
- A trait is only a car's main appeal. "Practical" was on 62 of the 114 deck cars and said little about taste; it is now for cars chosen for room and usefulness. Near-twins share their traits, and a test checks them
- Suggestions are ranked by the price itself, not its range, because $44,000 is closer to $46,000 than to $31,000. The filter and the results still use ranges
- A car that few people would thank us for is marked `suggestLast`, so it comes after others that fit about as well, but is never hidden, because someone may want just that. So far: Mitsubishi Mirage and Dodge Grand Caravan. The choice is ours: no rating is copied from a magazine

## Risks

- Hand-written tags may not match real taste: M3 tests this before the catalog grows. Testing showed taste often follows looks or price across body styles, which is why traits and prices now count as patterns; that depends on the traits being tagged well
- Brand coverage can tilt the deck toward SUVs and sedans, which most brands sell: score each style by its share of likes, not its count
- People may judge the photo, not the car: front three-quarter, daylight, uncluttered
- Safari deletes saved data after 7 days of use without a visit, unless the app is installed: the results offer to install, and a results link is a backup
- iPhone keeps separate storage for the installed app: swipes come over by pasting a results link; still to be tried on a real phone

## Open questions

- Which brands count as major? Suggested: the 20 that sell the most in the US
- Deck cars are checked against the sources in `data/sources.json`, and the models outside the deck have a source for each starting price in `data/model-prices.json`. Their names are checked against NHTSA's list, which says when a model was certified and not when it was last sold, so end years were checked by search on 2026-12-18. Their fuels, body styles and traits come from general knowledge. EPA data could check the fuels; fueleconomy.gov was down on 2026-12-16, and web.archive.org has a copy
