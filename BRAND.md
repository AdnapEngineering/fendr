# Fendr brand

**The idea:** Fendr is the road signs on the way to your kind of car. Every body style is an exit, and the deck narrows to the few you would take.

**One rule for every screen:** signs stand against the sky, and cars and controls are on the road. The page is flat sky above and flat asphalt below, with a white line painted along the edge of the road.

## Logo

- The symbol is an F whose top bar is a right-turn arrow, because right means yes in Fendr.
- The letters are drawn in the style of US highway signs. They are shapes, not a font, so never type the name in Overpass as a stand-in.
- The wordmark already starts with the symbol, so never put the two side by side.
- On sky, the F is guide green and the rest is asphalt. On green or asphalt, all of it is white.
- Keep it at least 20px tall, with half its height clear on every side.
- Use `Logo.tsx` in the app and `public/icons/icon.svg` for icons.

## Color

| Name      | Hex       | Use                                                                        |
| --------- | --------- | -------------------------------------------------------------------------- |
| Sky       | `#cde0eb` | The top of every page, and the phone's status bar                          |
| Asphalt   | `#2b3136` | The road, and text on sky, white and yellow                                |
| Guide     | `#00634a` | Signs                                                                      |
| Go        | `#00805f` | Only the Like answer that rises over a sign                                |
| Caution   | `#ffcc00` | Only Pass, and passed cars in the progress line                            |
| White     | `#ffffff` | Text on green and asphalt, sign borders, and buttons on the road           |
| Reflector | `#5fd3a8` | Liked cars in the progress line, bullets on a sign, and the bars for looks |
| Gravel    | `#c5d0d7` | Quiet text on the road and on signs                                        |
| Slate     | `#4a555d` | Sign posts, and the space behind a photo that is still loading             |

Like is always a circle with a heart, and Pass is always a diamond with a cross. Color is never the only difference between them.

## Type

Overpass is the only typeface. It is based on US highway lettering.

- Page headings are 36px, extra bold and tight.
- Model names are extra bold and the same size on every card: the largest at which the longest name still fits.
- Facts are regular, with the value in bold.
- Use sentence case everywhere.

## Voice

Short, plain, warm and a little dry. Jokes never go in buttons or errors.

| Do                                    | Don't                                |
| ------------------------------------- | ------------------------------------ |
| You passed on every one. Fair enough. | Oops! Looks like you stalled out!    |
| Erase my swipes and start over        | Hit the brakes                       |
| Seats, at most: 5                     | 5-passenger capacity, trim dependent |

## Motion

Motion answers the person. The answer rises as they drag and fills the sign when letting go will count, and the small car moves one dash with each swipe.

Two things move by themselves, once each: the first card leans both ways to show how to swipe, and the body styles drive onto the results sign. Nothing loops, and both stay still for anyone who has asked their device for less motion.

## The car card

From top to bottom: the body style on a tab, the photo, the make, the model, then three facts (years, price and what it runs on). Everything else waits in the details, because more on the card slows the swiping.

- **Nothing jumps.** On any one screen, the photo and the sign are the same height on every card.
- **Nothing covers or tints the photo,** and no crop may cut off the nose or tail.
- **Tall photos** lose some sky and road. When choosing one, check that the roof and wheels survive.
- **Wide photos** are shown whole, with a blurred copy filling the strips above and below.
- **Until a photo loads,** or if it can't, the silhouette of its body style takes its place.
- **The note about the photo,** such as "2022 model shown", sits beside the make and apart from the facts, because it is about the picture.
- **On a phone,** Pass, Undo and Like lie along the foot of the sign as outlined, see-through buttons. They cover no text, and they fade during a drag. When the screen is short, the photo gives up height first.

## The results

On the sky:

- "Your kind of car", then one line saying why, such as "You liked 5 of 6 off-road SUVs".
- A distance sign with each body style, look or price, and how many they liked. When every kind of SUV is named along with other styles, the SUVs are one line. Only body styles get a silhouette, because silhouettes are body shapes.

On the road, in this order:

1. **What next:** "Keep swiping" and "Share results" side by side, so nobody has to scroll past the cars to find them.
2. **"Your car personality":** a name and one line for the look they liked most, such as "The Driver", with counts for each look they liked more than cars in general. The name is for fun, and the counts are the facts. Left out when no look stands out.
3. **Filters:** a dropdown each for price, seats, what it runs on, size and whether it is still sold new. One in use turns white. Price is left out when the result is itself a price.
4. **A section for each result:** suggestions with a reason ("Boxy and rugged, like the Jeep Wrangler"), then other models that fit, then cars already liked.
5. **The install offer,** which never appears on the deck. "Not now" hides it, and "Install" stays at the top of the page.
6. **"About Fendr".**
7. **"Start over",** alone at the very end, because it erases everything.

Other cases:

- **No pattern:** there is no sign. Lead with what stood out as a count ("You liked 5 of 5 sporty cars"), never as their taste, and say under it that it is a hint and not a clear pattern. When nothing stood out, the heading is "No clear pattern yet". When something stood out, offer "Check with 6 more" in place of "Keep swiping". Then show "Our best guess so far", and say that it is only a guess.
- **A shared link** shows the same results with "they" and "their", since they may be a friend's.
- **Details:** tapping a car opens a green window with the photo, the facts, the photo credit and Close. It comes from the bottom on a phone and is centered on a wider screen. Tapping outside closes it too.

## On a computer

- "About Fendr" sits to the left of the deck and "Made for your phone", with a QR code, to the right. Both need a window at least 1024px wide.
- Results spread out to four cars a row. The sign, the buttons and the install offer stay as wide as the deck.
- With a mouse, Pass and Like show the arrow key that does the same.
- The QR code is `public/qr.svg`. Run `npm run qr` if the address changes.
