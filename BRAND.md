# Fendr brand

**The idea:** Fendr is the road signs on the way to your kind of car. Every body style is an exit, and the deck slowly narrows to the two or three you would take.

**One rule for every screen:** signs stand against the sky, cars and controls are on the road. The page is flat sky above and flat asphalt below, with a painted white line at the edge of the road (`.road`).

## Logo

- The symbol is an F whose top bar is a right-turn arrow. Right means yes in Fendr.
- The letters were drawn for Fendr, in the style of US highway signs, and are shapes, not a font. Never retype the name in Overpass to stand in for it.
- The wordmark starts with the symbol, so never put the two side by side. Use `Logo.tsx` in the app and `public/icons/icon.svg` for icons.
- On sky, the F is guide green and the rest is asphalt. On green or asphalt, all of it is white. Keep it at least 20px tall, with half its height clear on all sides.

## Color

| Name      | Hex       | Role                                                                  |
| --------- | --------- | --------------------------------------------------------------------- |
| Sky       | `#cde0eb` | Top of every page, the phone's status bar                             |
| Asphalt   | `#2b3136` | Road; text on sky and yellow                                          |
| Guide     | `#00634a` | Signs about cars, the Like button                                     |
| Go        | `#00805f` | Only the Like answer that rises over a sign                           |
| Caution   | `#ffcc00` | Only Pass, and passed cars in the lane line                           |
| White     | `#ffffff` | Lettering on green and asphalt, sign borders, other buttons           |
| Reflector | `#5fd3a8` | Liked cars in the lane line                                           |
| Others    |           | Gravel `#c5d0d7`: quiet text on the road. Slate `#4a555d`: sign posts |

Like is always round and green, Pass is always a yellow diamond. Nothing covers or tints a car photo, and no crop may cut off the car's nose or tail.

## Type

Overpass, drawn from US highway lettering, is the only typeface. Model names are extra bold and the same size on every car: the biggest at which the longest name fits (`.model-name`). Headings are extra bold, 36px, tight. Facts are regular with a bold value. Sentence case everywhere.

## The car card

The photo space (12:7, so 200px high on a 375px phone) and the sign are the same height on every card, so nothing jumps from car to car. Photos taller than the space lose sky and road. When choosing one, check that the roof and wheels survive. Wider photos are shown whole, and a blurred copy of the same photo fills the strips above and below. Until a photo loads, or if it can't, the silhouette of its body style takes its place, in white at 40%.

Top to bottom: body style on the tab, photo, make, model name, then three facts as label and value rows: years, price and what it runs on. More than that slows the swiping, so the rest is in the details that open from the results. Photo credits are there and on `/cars`, which the header always links to. A short line about the photo, such as "2022 model shown", goes right under the photo: 12px, right-aligned on the same line as the make (`absolute top-5 right-6 text-xs short:top-4`). It is about the picture, so it never joins the facts, and there it takes no height from the photo on a small phone.

On a phone (under 640px wide) the photo and the sign take most of the screen, but never so much that the progress below them is out of view. On a short screen the text and buttons get smaller, then the photo gives up height. Pass, Undo and Like lie along the foot of the sign as see-through buttons: a white outline, with the diamond and the circle drawn as outlines too. They cover none of the text, and fade while a card is dragged so the answer can fill the sign.

## Motion

It answers the person: the answer rises as they drag and fills the sign when letting go will count, and the small car moves one dash per swipe. The one exception is the first card, which leans each way once. Nothing loops.

## Voice

Short, plain, warm, a little dry. Jokes never go in buttons or errors.

| Do                                    | Don't                                |
| ------------------------------------- | ------------------------------------ |
| You passed on every one. Fair enough. | Oops! Looks like you stalled out!    |
| Erase my swipes and start over        | Hit the brakes                       |
| Seats, at most: 5                     | 5-passenger capacity, trim dependent |

## The results screen

- **Sky:** "Your kind of car", one line saying why ("You liked 5 of 6 off-road SUVs", or "7 of 9 sporty cars", or "6 of 8 cars that start under $30k"), then one distance sign: a `Silhouette`, the body style, and how many they liked on the right. A trait or a price has no silhouette, since silhouettes are body shapes: its name ("Sporty", "Under $30k") stands alone.
- **Road:** one section per body style, trait or price, best first, headed by its silhouette (body styles only) and name as on `/cars`. Suggestions first, each with a reason ("Boxy and rugged, like the Jeep Wrangler"), then a plain list of other models that fit, then the cars already liked. Two to a row, in a 25:12 photo space, which is a little wider than on the cards.
- **Price:** under the "What next" buttons, "Starting price", then "Any price" and the four price ranges as outlined buttons, white when chosen. Any number can be chosen. Not shown when the result is itself a price.
- **Details:** tapping a car opens a guide green window from the bottom of the screen: photo, name, every fact we have, photo credit, Close. A tap outside it closes it too.
- **In a shared link:** the same screen, but it says "their" and "they", since it may be a friend's.
- **Install offer:** an outlined box after the last section, never on the deck. "Not now" hides it for good, and "Install" stays beside "About & credits".
- **What next:** "Keep swiping" and "Share results" side by side at the start of the road, right under the sign, so nobody scrolls past the cars to find them. "Start over" is alone at the very end, because it erases everything. No undo: the deck has one.
- **No pattern yet:** no sign. Say so plainly ("…but no body style, look or price stands out") and offer "Keep swiping". On the road, "Our best guess so far" shows the four closest cars before the ones already liked, and says it is only a guess.

## On a computer

- **Beside the deck**, from 1024px wide: "About Fendr" on the left and "Made for your phone", with a QR code, on the right. Both are guide signs, so they read the same on the sky and the road. Never beside or under the deck on a phone, where the card needs the room: there, "About Fendr" is at the end of the results and on `/cars`.
- **Results** spread out to four cars a row, with the "More that fit" list in two columns. The sign, the buttons, the install offer and "Start over" stay the width of the deck. "About Fendr" waits after the last section, as it does on a phone.
- **With a mouse**, Pass and Like show the arrow key that does the same.
- The QR code is `public/qr.svg`. Run `npm run qr` if the address changes.
