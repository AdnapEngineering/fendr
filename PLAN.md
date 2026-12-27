# The plan for Fendr

Fendr helps you find your kind of car by swiping on real ones. This page covers what it aims for, what is done, what testing has shown and why it works the way it does. For a quick introduction, see the [README](README.md).

## Where it stands

_Updated 2026-12-19._

| Milestone                      | Status                                                                   |
| ------------------------------ | ------------------------------------------------------------------------ |
| M1 Live, installable app       | Live. Still to check on a real phone                                     |
| M2 Swipe deck                  | Done                                                                     |
| M3 Results people agree with   | Built. Now being tested with people                                      |
| M4 Like totals                 | Not started                                                              |
| M5 Full deck of about 150 cars | 127 cars so far                                                          |
| M6 Filters and saved cars      | Partly done early: filters, car details, share links and install support |

**Next:** finish testing with 3 to 5 people, then build M4.

## Goal

Anyone with a phone can find out what kind of car they like, without signing up. They might be curious, or just starting to shop.

After 12 to 20 swipes, they see:

- what they like: a body style, a look such as "sporty", or a price range
- up to 10 cars that match, with a reason for each
- every other model that fits

Three things must never get worse: swiping feels instant, the app works offline, and more swipes don't make the suggestions worse.

## What is in and out

**In:** cars sold new in the US for at least one model year since 2016. There are 444 models, and 127 of them are in the swipe deck.

**Out:**

- **Cars few people could buy, even new,** such as the Hyundai Nexo. Exotics, commercial vans and heavy-duty versions are out too. `data/nhtsa.json` gives the reason for each.
- **Accounts and syncing.** The first version works on one device.
- **Dealer listings, live prices and trims.** Fendr is about taste, not shopping.
- **A "super like".** It adds a gesture without improving the results much.
- **Results written by AI.** Plain scoring is free, easy to test, works offline and can explain itself.

## How it works

1. **The deck starts broad.** The first ten cards show a typical car of each body style.
2. **It narrows.** As likes add up, most cards come from the two or three body styles the person likes best. Cars with a look they like, such as sporty, also come up more often. A few cards from other styles stay in, so one pass never rules a style out.
3. **It stops when a pattern is clear,** after 12 swipes at the earliest and 20 at the latest. A pattern is one to three body styles, one or two looks, or one or two neighboring price ranges. All SUVs together can be one of the three styles, as in SUVs, sedans and minivans.
4. **It shows matches.** Cars are ranked by body style, look, price, size and fuel. A few of the best matches are held back from the deck, so there is something new to suggest.
5. **It describes their taste.** A "car personality", such as "The Driver", sums up the look they liked most, with the counts behind it. Filters for price, seats, fuel, size and what is still on sale narrow the list without changing the taste.
6. **If nothing is clear, it leads with what stood out,** such as "You liked 17 of 21 SUVs", says that this is a hint and not a pattern, and shows the four closest cars, labeled as a guess. If something stood out, 6 more cards can check it: half are in it and half are not.

A look or a price range needs stronger evidence than a body style. There are more of them, so one is more likely to fit by chance.

## What testing shows

### With people

The first testers often saw "No clear pattern yet", because their taste crossed body styles. Since then, results can name a look or a price range, and the no-pattern screen offers a guess.

Testing now uses [/test](https://fendr.adnapengineering.workers.dev/test). People swipe as usual, then rate Fendr's suggestions mixed with 10 random cars, without being told which are which. Nothing leaves their phone until they send their answers.

| Target                                                | So far (3 people)                  |
| ----------------------------------------------------- | ---------------------------------- |
| People like at least 6 of 10 suggestions              | 6 of 12, all labeled as a guess    |
| They like the suggestions more often than random cars | 6 of 12, against 9 of 30 at random |
| At most 1 in 3 people get no clear pattern            | 3 of 3                             |

Three people are too few to judge by, but none got a clear result, and each for a different reason:

- **The first has two separate tastes,** sporty cars and rugged trucks and SUVs. They liked all 4 guesses, but Fendr couldn't name the pattern.
- **The second likes SUVs of any kind.** They liked 6 of 11 SUVs and none of the 9 other cars, but none of the 4 guesses. Fendr counted compact, large and off-road SUVs as three separate choices, which took more evidence than 20 swipes gave. They kept going to 45 swipes, and it named large SUVs at swipe 25.
- **The third likes full-size trucks.** They liked all 4 full-size trucks and none of the 3 midsize ones, and 3 of the 13 other cars. Fendr names body styles, looks and prices but not sizes, so trucks were only 4 of 7, and nothing stood out. They liked 2 of the 4 guesses.

Two changes came from the first two:

- **All SUVs together now count as one choice.** In simulations, 94% of people who like any SUV get a result by 20 swipes, up from 87%. Random swipers are fooled at most 9.3% of the time, up from 9.1%. With the new scoring, the second tester would have had a result at 20 swipes.
- **The no-pattern screen says what stood out,** as plain counts, such as "You liked 5 of 5 sporty cars and 5 of 8 rugged cars". It doesn't claim a pattern.

The third tester had both changes, but neither fit their taste. One change came from that:

- **The no-pattern screen counts full-size, midsize and compact trucks apart,** so the third tester would have seen "You liked 4 of 4 full-size trucks". Results still don't name a size of truck. Random swipers already get a result up to 9.3% of the time, against a limit of 10%, and each new group gives chance another try.
- **Six more cards can check what stood out.** Three are in it and three are not, and only that one thing is tested, so the bar can be lower without fooling random swipers more often. In simulations of less clear-cut people, results by 26 swipes go from 26% to 41% for one look, and from 16% to 24% for full-size trucks. Testers get the check without being asked, so a test can end at 26 swipes.

Someone outside the test then shared 36 swipes with no pattern: they liked 17 of 21 SUVs, 4 of 5 sedans, 2 of 3 minivans and none of the 7 other cars. All SUVs together counted as one choice, but only on their own. Two changes came from that:

- **SUVs can be named with up to two other styles,** whichever they are. A "family cars" group would have fit that person better, but only that person. In simulations of less clear-cut people who like SUVs and any two other styles, results by 26 swipes go from about 34% to 40%. That person would have had a result at swipe 27. People who like one look, or only trucks, get a result as often as before.
- **The no-pattern screen leads with the count,** instead of calling 17 of 21 "not enough to be sure".

Mixing more cars from outside the likely pattern into "Keep swiping" was tried too. It made no difference that could be told from chance, so it was left out.

### With simulated people

Automated tests swipe as hundreds of made-up people and fail if the results fall below these limits. Most of them like 90% of the cars in their taste and 10% of the rest.

| Who is swiping                                        | What must hold                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Likes one to three body styles                        | Half get results within 16 swipes, and the top style is right at least 95% of the time            |
| Likes any SUV                                         | At least 90% get a result by 20 swipes, and it names an SUV                                       |
| Likes one look                                        | At least 50% get results by 20 swipes, and 70% by 30                                              |
| Likes either of two looks                             | At least 40% by 20 swipes, and 60% by 30                                                          |
| Likes one price range                                 | At least 40% by 20 swipes, and 70% by 30                                                          |
| Any of the three groups above                         | At least 85% of results name the look or price they like, not just a body style that goes with it |
| Likes cars at random                                  | At most 10% get a result by 20 swipes. This is already close to the limit                         |
| Likes cars at random, and checks what stood out       | At most 10% get a result by 26 swipes. This is at the limit                                       |
| Less clear-cut: one to three body styles, 75% and 20% | At least 38% get results by 20 swipes, and 43% by 26 with the check                               |
| Less clear-cut: SUVs and any two other styles         | At least 38% by 20 swipes, and 40% by 26 with the check                                           |
| Less clear-cut: one look, 75% and 20%                 | At least 21% by 20 swipes, and 40% by 26 with the check                                           |
| Shaped like one of the first three testers            | At least 25%, 60% and 13% by 20 swipes, and 33%, 65% and 20% by 26 with the check                 |

The tests also check that the deck keeps narrowing, that suggestions beat a random deck, and that more swipes don't make them worse.

Real testers were less clear-cut than 90% and 10%. The third liked 4 of the 4 cars in their taste and 3 of the 16 others. With people like that, about half as many get a result, so the last four rows hold the engine to them too.

The 10% limit for random swipers holds for the 400 people the tests use. On 1,200 others who like about half of the cars, measured 2026-12-23, about 11% got a result by 26 swipes, both before and after SUVs could be named with other styles.

These people like cars exactly as they are tagged. Only real testers can show whether the tags are right.

### In the lab

`npm run lab` measures the engine on seeds the tests don't use, so a change can't pass by fitting them. It uses 400 made-up people of each kind (from `src/lib/personas.ts`, the same people the tests use) and 2,000 random swipers at each like rate. It also replays the share links in `testers.txt`, as a check only. Testers' tastes are never something to tune to.

A change to the engine goes in only if the lab shows all of these:

- Random swipers get a result at most 9% of the time, by 20 swipes and by 26 with the check. That leaves room under the tests' 10%.
- No kind of person gets results more than 3 points less often.
- On average, less clear-cut people get results more often.
- Results still name the right group: at least 95% of the time for body-style fans, 85% for look fans.

Measured 2026-12-23 before the changes and 2026-12-26 after them, by 20 swipes and then by 26 with the check:

| Who is swiping                                                  | Before the looks-first changes | Looks re-tagged |
| --------------------------------------------------------------- | ------------------------------ | --------------- |
| Less clear-cut people (75% and 20%) and tester shapes, averaged | 31% and 38%                    | 32% and 39%     |
| Clear-cut people (90% and 10%), averaged                        | 63% and 73%                    | 60% and 72%     |
| Less clear-cut, one look                                        | 22% and 36%                    | 23% and 33%     |
| Shaped like tester 1: sporty, or rugged trucks and SUVs         | 24% and 34%                    | 33% and 46%     |
| Shaped like tester 3: full-size trucks                          | 15% and 21%                    | 15% and 22%     |
| Random swipers, worst of the four like rates                    | 10.1% and 10.9%                | 9.4% and 10.1%  |

Before any change, random swipers were already over the 9% target on these seeds, and over the tests' 10%. Re-tagging the looks pushed the tests' own random swipers just over 10% at 26 swipes, so the bar before and after swipe 20 rose from 5.3 to 5.5. That brought them back to 10%, and lowered two limits in the table above by one or two points. A second look at the photos on 2026-12-26 corrected six cars, and the limit for one look by 20 swipes came down from 25% to 21%. On 1,600 fresh people it is 23% with or without those six corrections, so 25% had only held on the tests' own 200. The made-up people like cars by their tags, so the people who like a look changed with the tags too. Replayed, only the second of the three testers gets a result by 20 swipes, before and after.

## Milestones

### M1 Live, installable app

Done when the public site installs on a phone and opens offline. It is live, and browser tests cover offline use. Installing it on a real phone is still to be checked.

### M2 Swipe deck ✓

Dragging, buttons, arrow keys, undo and saved swipes all work, and a reload keeps your place.

### M3 Results people agree with

Done when 3 to 5 people have been tested and the targets [above](#with-people) are met. Everything it needs is built:

- [x] Results can name a look or a price range
- [x] With no pattern, show a guess instead of an empty screen
- [x] Deal more cars with a look the person likes
- [x] Use clearer tags, and compare actual prices instead of price ranges
- [x] Count all SUVs together as one choice
- [x] With no pattern, say what stood out
- [x] Count trucks of each size apart in what stood out
- [x] Check what stood out with 6 more cards
- [ ] Test the new version with 3 to 5 people and record the results

### M4 Like totals

Show how many people liked each car, such as "72% liked this", using a small API and a Turso database.

Done when each device counts once per car, undo corrects the total, requests are rate limited, and swiping works the same when the API is down.

### M5 Full deck

About 150 cars, with 10 to 12 of each body style where the US market has that many.

Done when every photo and tag has been reviewed on one page, and a test fails if a major brand sells a compact SUV, large SUV, truck or sedan but has none in the deck. That test is not written yet.

### M6 Filters and saved cars

Done when swipes survive installing the app on a real iPhone, airplane mode works on a real phone, and an automated accessibility check (axe) finds no problems.

## Decisions

Each one has a cost, which is listed with it.

### The app

| Decision                                          | Why                                                                   | Cost                                               |
| ------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------- |
| React with Vite, not Astro                        | The screens share saved state                                         | The HTML for each page holds no content of its own |
| Hand-written dragging                             | An animation library was 39% of the JavaScript, for one gesture       | More of our own code, covered by browser tests     |
| The first photo loads alone, then three at a time | Loading seven at once made the first photo a second slower on slow 4G | Later photos start a little later                  |
| Photos are AVIF                                   | They are about half the size of WebP here                             | iPhones need iOS 16.4 or later                     |
| Not every photo is saved for offline use          | Most people see only 12 to 20 cars                                    | A car first seen offline shows an outline instead  |
| The app offers to install only with the results   | Before that, there is nothing to keep                                 | People who never finish never see the offer        |
| A results link holds the swipes after the "#"     | Browsers never send that part to a server                             | A link can't be taken back once it is shared       |

### The cars

| Decision                                      | Why                                                                           | Cost                                   |
| --------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------- |
| Cars are stored in the code, not a database   | Each is reviewed by hand, and an outage can't block a build                   | Every change needs a deploy            |
| Photos are stored with the code               | Builds don't depend on Wikimedia                                              | A larger repository                    |
| The deck and the full model list are separate | Swiping needs good photos, but results shouldn't miss a model for lack of one | Hundreds of models to write and check  |
| Few deck cars start over $70,000              | Most people here wouldn't buy one                                             | Fewer luxury and electric cars         |
| Cards show a starting price, not a range      | A range hid that a car was near the top of it                                 | 444 prices to keep up to date          |
| Cards show only years, price and fuel         | More on the card slows the swiping                                            | Seats and other details are a tap away |

- **Best sellers come first.** The deck has the ten best sellers of each body style in 2025, where ten were sold and counted, using GoodCarBadCar's full-year figures. There are gaps: wagons have almost no published figures, only seven minivans had sales, and a coupe and its convertible are counted together.
- **Some expensive cars are in on purpose.** Best sellers such as the Chevrolet Corvette and Porsche 911 stay in, because few coupes and convertibles are sold. The Cadillac Escalade and Rivian R1T were added so that the deck has an expensive large SUV and truck.
- **A look is what the photo shows.** Each look has a rule for what a photo shows, in `src/lib/catalog.ts`, and none goes on a car for its badge or for what it is known for. "Practical" is gone (2026-12-23): it meant room, which a photo can't show, and SUVs and minivans already say it as body styles. Every look is on 15% to 35% of the deck, and no two share more than 60% of their cars, so each says something and they can be told apart. Close relatives, such as a coupe and its convertible, share their looks.
- **The Tesla Model S and Audi A5 count as sedans.** Car and Driver calls them hatchbacks, but US shoppers think of them as sedans.
- **A car still on sale lists only the fuels you can buy it with today,** because people read the list as a choice they have.
- **Car numbers changed once,** on 2026-12-19, before Fendr was promoted. An older link that includes a car numbered above 100 may show a different car.

### The results

| Decision                                             | Why                                                                                       | Cost                                                  |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| A look or a price can be the result                  | Testers' tastes crossed body styles                                                       | More ways to be wrong by chance, so the bar is higher |
| SUVs and up to two other styles can be the result    | Someone who liked SUVs, sedans and minivans got no result                                 | Results by chance are at the limit                    |
| Check what stood out, instead of more swipes for all | 25 swipes for everyone needed a higher bar and added only 2 to 4 points in simulations    | 6 more swipes for some, and only if they choose       |
| The best matches are held back from the deck         | Otherwise swiping would use up the good suggestions                                       | Slightly fewer likes while swiping                    |
| Filters change the results, not the deck             | Only 26 of the 127 deck cars start under $30,000, too few to learn a taste from           | People swipe on cars they wouldn't pay for            |
| Suggestions compare actual prices, not price ranges  | $44,000 is closer to $46,000 than to $31,000                                              | None so far                                           |
| The seat filter counts the most seats on any version | A family that needs eight seats should see every car that offers them                     | The version someone finds for sale may have fewer     |
| A "car personality" goes with the results            | It makes the looks someone liked easy to read and fun to share, with the counts beside it | Not tested, and it can rest on as few as three likes  |
| Like totals will need a minimum number of votes      | "100% liked this" from one person is misleading                                           | New cars show no total at first                       |

A few cars that people are unlikely to thank us for come last among equal matches, but are never hidden. So far these are the Mitsubishi Mirage and Dodge Grand Caravan. That is our own judgment, not a magazine's rating.

## Risks

- **The tags may not match how people see cars.** The deck's looks were checked against its photos on 2026-12-23. The models outside the deck have no photos, so theirs come from general knowledge. Testing with people is the check.
- **Some brands sell mostly SUVs and sedans,** which could tilt the deck. Each style is scored by its share of likes, not the number.
- **People may judge the photo instead of the car.** Photos should be taken from the front corner in daylight, with a plain background.
- **Safari deletes saved data** after seven days of use without a visit, unless the app is installed. The results offer to install it, and a results link works as a backup.
- **On an iPhone, the installed app has separate storage.** Swipes carry over by pasting a results link. This still has to be tried on a real phone.

## Open questions

- **Which brands count as major?** The suggestion is the 20 that sell the most in the US.
- **How should the models outside the deck be checked?** Their names are checked against federal (NHTSA) records, and each price has a source. Their fuels, seats, body styles and looks come from general knowledge. Federal fuel economy (EPA) data could confirm the fuels.

## For contributors

- **Built with:** React 19, TypeScript, Vite, Tailwind and `vite-plugin-pwa`, hosted on Cloudflare
- **Where things are:** deck cars in `data/cars.ts`, other models in `data/models.ts`, scoring in `src/lib/taste.ts`, the made-up people who test it in `src/lib/personas.ts`, and sources in `data/sources.json` and `data/model-prices.json`
- **Before a pull request:** run `npm test`, `npm run check`, `npm run format:check` and `npm run test:e2e`. For a change to the engine, also run `npm run lab` before and after, and put both tables in the pull request
