import { describe, expect, it } from 'vitest';
import { cars } from '../../data/cars';
import { BODY_STYLES, FUELS, SIZES, TRAITS, type BodyStyle, type Trait } from './catalog';
import { priceBand } from './price-band.ts';
import { randomFrom } from './random';
import { simulate } from './simulate';
import {
  canCheck,
  CHECK_CARDS,
  checking,
  favorites,
  guesses,
  sameGroup,
  type Group,
  LAST_RESULT,
  leadingStyles,
  looks,
  results,
  resultsDue,
  scorer,
  standouts,
  type Answer,
  type TasteCar,
} from './taste';

const DECKS = 200;
const decks = Array.from({ length: DECKS }, (_, i) => i);
const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** A person who likes 90% of cars in one to three styles, and 10% of the rest. */
function fan(deck: number) {
  const random = randomFrom(deck * 13 + 1);
  const loves = BODY_STYLES.map(body => ({ body, order: random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, 1 + (deck % 3))
    .map(({ body }) => body);
  return { loves, chance: (car: TasteCar) => (loves.includes(car.body) ? 0.9 : 0.1) };
}
const share = (answers: Answer[], loves: BodyStyle[]) =>
  average(answers.map(({ car }) => Number(loves.includes(car.body))));

/** The swipe at which results first show, or undefined if none do by the last one. */
const resultAt = (answers: Answer[]) => {
  if (!favorites(answers).length) return undefined;
  for (let n = 1; n <= answers.length; n++) {
    if (favorites(answers.slice(0, n)).length) return n;
  }
  return undefined;
};

describe('a person with a taste', () => {
  const people = decks.map(deck => {
    const { loves, chance } = fan(deck);
    return { loves, answers: simulate(cars, deck * 977 + 3, LAST_RESULT, chance) };
  });

  it('sees more of their styles as they swipe', () => {
    const early = average(people.map(p => share(p.answers.slice(0, 10), p.loves)));
    const late = average(people.map(p => share(p.answers.slice(10), p.loves)));
    expect(late).toBeGreaterThan(early * 1.5);
  });

  it('gets results within 16 swipes half of the time, and the top style right', () => {
    const at = people.map(p => ({ ...p, n: resultAt(p.answers) })).filter(p => p.n);
    expect(at.filter(p => p.n! <= 16).length / DECKS).toBeGreaterThanOrEqual(0.5);
    const right = at.filter(p => {
      const [top] = favorites(p.answers.slice(0, p.n!));
      return top?.kind === 'body' && p.loves.includes(top.value);
    });
    expect(right.length / at.length).toBeGreaterThanOrEqual(0.95);
  });

  it('who likes any SUV nearly always gets results, naming an SUV', () => {
    const suv = (body: BodyStyle) => body.endsWith('-suv');
    const tops = decks.map(deck => {
      const chance = (car: TasteCar) => (suv(car.body) ? 0.9 : 0.1);
      return favorites(simulate(cars, deck * 977 + 3, LAST_RESULT, chance))[0];
    });
    const named = tops.filter(top => top?.kind === 'body' && suv(top.value));
    expect(named.length / DECKS).toBeGreaterThanOrEqual(0.9);
  });

  it('never gets results before 12 swipes', () => {
    expect(Math.min(...people.map(p => resultAt(p.answers) ?? 99))).toBeGreaterThanOrEqual(12);
  });

  it('still has unseen cars to be shown in the styles they like', () => {
    const found = people.filter(p => favorites(p.answers).length);
    for (const { answers } of found) {
      expect(results(cars, answers)[0]!.suggestions.length).toBeGreaterThanOrEqual(2);
    }
  });
});

it.each([0.2, 0.35, 0.5, 0.65])(
  'rarely finds a pattern in someone who likes cars at random, at a rate of %s',
  chance => {
    const people = Array.from({ length: 400 }, (_, i) => i);
    const fooled = people.filter(i =>
      resultAt(simulate(cars, i * 977 + 3, LAST_RESULT, () => chance))
    );
    expect(fooled.length / people.length).toBeLessThanOrEqual(0.1);
  }
);

it.each([0.2, 0.35, 0.5, 0.65])(
  'rarely finds a pattern in someone who likes cars at random and checks what stood out, at %s',
  chance => {
    const people = Array.from({ length: 400 }, (_, i) => i);
    const fooled = people.filter(
      i => favorites(simulate(cars, i * 977 + 3, LAST_RESULT + CHECK_CARDS, () => chance)).length
    );
    expect(fooled.length / people.length).toBeLessThanOrEqual(0.1);
  },
  30_000
);

describe('checking what stood out', () => {
  // The third tester's swipes, in order: all 4 full-size trucks, none of the 3 midsize ones, and 3
  // of the 13 others. "+" is a like.
  const third: Answer[] = (
    '+ford-f-150 -honda-cr-v -toyota-gr86 -tesla-model-3 +kia-telluride -honda-odyssey ' +
    '+toyota-crown-signia -ford-mustang-convertible -jeep-wrangler -volkswagen-golf-gti ' +
    '+gmc-sierra-1500 -toyota-grand-highlander -jeep-gladiator +chevrolet-silverado-1500 ' +
    '+volvo-xc90 +toyota-tundra -bmw-4-series-convertible -volvo-v90-cross-country ' +
    '-toyota-tacoma -ford-ranger'
  )
    .split(' ')
    .map(swipe => ({ car: cars.find(car => car.id === swipe.slice(1))!, liked: swipe[0] === '+' }));
  const fullSize = { kind: 'body', value: 'truck', size: 'large' } as const;
  const notTrucks = cars
    .filter(car => car.body !== 'truck' && !third.some(answer => answer.car === car))
    .slice(0, CHECK_CARDS);
  const then = (liked: boolean) => [...third, ...notTrucks.map(car => ({ car, liked }))];

  it('checks what stood out, when no pattern was clear by 20 swipes', () => {
    expect(favorites(third)).toEqual([]);
    expect(checking(third)).toEqual(fullSize);
    expect(canCheck(third)).toBe(true);
    expect(canCheck(then(false))).toBe(false);
    expect(checking(third.slice(0, 19))).toBeUndefined();
  });

  it('names what stood out if the six cards bear it out, and nothing if they do not', () => {
    // Passing 6 more cars that are not full-size trucks makes 4 of 4 against 3 of 22.
    expect(favorites(then(false))).toEqual([fullSize]);
    // Liking all 6 makes 4 of 4 against 9 of 22, which chance could do.
    expect(favorites(then(true))).toEqual([]);
    // Nothing is named partway. More swipes can change the result but never take it away.
    expect(favorites(then(false).slice(0, -1))).toEqual([]);
    expect(favorites([...then(false), { car: cars.at(-1)!, liked: true }])).not.toEqual([]);
  });

  it('shows the results after the six cards, not after ten', () => {
    expect(resultsDue(third, null)).toBe(true);
    expect(resultsDue(third, LAST_RESULT)).toBe(false);
    expect(resultsDue(then(true).slice(0, -1), LAST_RESULT)).toBe(false);
    expect(resultsDue(then(true), LAST_RESULT)).toBe(true);
    // A tester doesn't choose: the check comes first.
    expect(resultsDue(third, null, { alwaysCheck: true })).toBe(false);
    expect(resultsDue(then(true), null, { alwaysCheck: true })).toBe(true);
  });
});

/**
 * People who tried the app (2026-12) often reached "No clear pattern yet", more than once, because
 * their taste crossed body styles. These people like 90% of cars with a trait, or at a price, and
 * 10% of the rest. Before results could name a trait or a price, about a quarter of trait fans got
 * a result by 20 swipes. Measured 2026-12-17 with these rules, by 20 and by 30 swipes: one trait
 * 0.57 and 0.78, either of two traits 0.47 and 0.69, one price 0.50 and 0.78.
 */
describe('a person whose taste crosses body styles', () => {
  const has = (car: TasteCar, trait: Trait) => car.traits.includes(trait);
  /** Thirty swipes each. The first twenty are the same as a run that stops at twenty. */
  const play = (likes: (deck: number) => (car: TasteCar) => boolean) =>
    decks.map(deck => simulate(cars, deck * 977 + 3, 30, car => (likes(deck)(car) ? 0.9 : 0.1)));
  /** The share of people with a result by this swipe. */
  const found = (people: Answer[][], by: number) =>
    people.filter(answers => favorites(answers.slice(0, by)).length).length / people.length;
  /** Of those with a result at 30 swipes, the share whose top group is one they like. */
  const right = (people: Answer[][], loves: (deck: number) => Group[]) => {
    const named = people.map((answers, deck) => ({ top: favorites(answers)[0], deck }));
    const some = named.filter(({ top }) => top);
    return (
      some.filter(({ top, deck }) => loves(deck).some(g => sameGroup(g, top!))).length / some.length
    );
  };

  const traitOf = (deck: number): Trait => TRAITS[deck % TRAITS.length]!;
  const otherTraitOf = (deck: number): Trait => TRAITS[(deck * 5 + 2) % TRAITS.length]!;
  // Price 4 is left out: only a few best sellers in the deck have it.
  const priceOf = (deck: number) => (1 + (deck % 3)) as 1 | 2 | 3;

  const traitFans = play(deck => car => has(car, traitOf(deck)));
  const twoTraitFans = play(deck => car => has(car, traitOf(deck)) || has(car, otherTraitOf(deck)));
  const priceFans = play(deck => car => car.price === priceOf(deck));

  it('has a taste the deck can show: every trait is on cars of at least five body styles', () => {
    for (const trait of TRAITS) {
      const bodies = new Set(cars.filter(car => has(car, trait)).map(car => car.body));
      expect(bodies.size, trait).toBeGreaterThanOrEqual(5);
    }
  });

  it('who likes one trait sees more of it as they swipe', () => {
    const share = (from: number, to: number) =>
      average(
        traitFans.flatMap((answers, deck) =>
          answers.slice(from, to).map(({ car }) => Number(has(car, traitOf(deck))))
        )
      );
    expect(share(10, 20)).toBeGreaterThan(share(0, 10) * 1.5);
  });

  it('is shown a guess they mostly like when no pattern shows by 20 swipes', () => {
    const likes = (car: TasteCar, deck: number) => Number(has(car, traitOf(deck)));
    const without = traitFans
      .map((answers, deck) => ({ answers: answers.slice(0, LAST_RESULT), deck }))
      .filter(({ answers }) => !favorites(answers).length && answers.some(({ liked }) => liked));
    expect(without.length).toBeGreaterThan(0);
    const guessed = without.flatMap(({ answers, deck }) => {
      const found = guesses(cars, answers);
      expect(found).toHaveLength(4);
      return found.map(({ car }) => likes(car, deck));
    });
    const unseen = without.flatMap(({ answers, deck }) =>
      cars.filter(car => !answers.some(answer => answer.car === car)).map(car => likes(car, deck))
    );
    expect(average(guessed)).toBeGreaterThan(average(unseen) * 1.5);
  });

  it('who likes one trait gets results by 20 swipes at least half the time', () => {
    expect(found(traitFans, LAST_RESULT)).toBeGreaterThanOrEqual(0.5);
    expect(found(traitFans, 30)).toBeGreaterThanOrEqual(0.7);
  });

  it('who likes either of two traits gets results by 30 swipes most of the time', () => {
    expect(found(twoTraitFans, LAST_RESULT)).toBeGreaterThanOrEqual(0.4);
    expect(found(twoTraitFans, 30)).toBeGreaterThanOrEqual(0.6);
  });

  it('who likes one price range gets results by 30 swipes most of the time', () => {
    expect(found(priceFans, LAST_RESULT)).toBeGreaterThanOrEqual(0.4);
    expect(found(priceFans, 30)).toBeGreaterThanOrEqual(0.7);
  });

  it('is told the trait or price they like, not only a body style that goes with it', () => {
    const trait = (value: Trait): Group => ({ kind: 'trait', value });
    expect(right(traitFans, deck => [trait(traitOf(deck))])).toBeGreaterThanOrEqual(0.85);
    expect(
      right(twoTraitFans, deck => [trait(traitOf(deck)), trait(otherTraitOf(deck))])
    ).toBeGreaterThanOrEqual(0.85);
    expect(
      right(priceFans, deck => [{ kind: 'price', value: priceOf(deck) }])
    ).toBeGreaterThanOrEqual(0.85);
  });

  it('gets suggestions with the trait they like, from any body style', () => {
    const shown = traitFans.flatMap((answers, deck) =>
      results(cars, answers)
        .filter(({ group }) => sameGroup(group, { kind: 'trait', value: traitOf(deck) }))
        .flatMap(({ suggestions }) => suggestions.map(({ car }) => ({ car, deck })))
    );
    expect(shown.length).toBeGreaterThan(0);
    for (const { car, deck } of shown) expect(car.traits).toContain(traitOf(deck));
    expect(new Set(shown.map(({ car }) => car.body)).size).toBeGreaterThanOrEqual(5);
  });
});

/**
 * The people above like 90% of the cars in their taste and 10% of the rest. The first three real
 * testers (2026-12) were less clear-cut: one liked 4 of their 4 cars and 3 of the 16 others, another
 * 6 of 11 and none of the other 9. These people like 75% of the cars in their taste and 20% of the
 * rest, or have the shape of a tester's taste. Measured 2026-12-20 by 20 swipes: one to three styles
 * 0.42, one trait 0.26, tester shapes 0.26, 0.65 and 0.16. With the six cards that check what stood
 * out, by 26: 0.46, 0.41, and 0.35, 0.67 and 0.24. The limits keep what they have.
 */
describe('a person whose taste is less clear-cut, as real testers were', () => {
  const has = (car: TasteCar, trait: Trait) => car.traits.includes(trait);
  /** With the check. The first 20 swipes are the same as a run that stops at 20. */
  const play = (chance: (deck: number) => (car: TasteCar) => number) =>
    decks.map(deck => simulate(cars, deck * 977 + 3, LAST_RESULT + CHECK_CARDS, chance(deck)));
  const found = (people: Answer[][], by = LAST_RESULT) =>
    people.filter(answers => favorites(answers.slice(0, by)).length).length / people.length;
  const checked = (people: Answer[][]) => found(people, LAST_RESULT + CHECK_CARDS);

  it('who likes one to three styles gets results by 20 swipes at least 40% of the time', () => {
    const people = play(deck => car => (fan(deck).loves.includes(car.body) ? 0.75 : 0.2));
    expect(found(people)).toBeGreaterThanOrEqual(0.4);
    expect(checked(people)).toBeGreaterThanOrEqual(0.45);
  }, 30_000);

  it('who likes SUVs and any two other styles gets results by 20 swipes at least 38% of the time', () => {
    // Every pair of the other styles in turn, so that this holds for no pair in particular.
    const others = BODY_STYLES.filter(body => !body.endsWith('-suv'));
    const pairs = others.flatMap((one, i) => others.slice(i + 1).map(two => [one, two]));
    const likes = (deck: number, { body }: TasteCar) =>
      body.endsWith('-suv') || pairs[deck % pairs.length]!.includes(body);
    const people = play(deck => car => (likes(deck, car) ? 0.75 : 0.2));
    expect(found(people)).toBeGreaterThanOrEqual(0.38);
    expect(checked(people)).toBeGreaterThanOrEqual(0.4);
  }, 30_000);

  it('who likes one trait gets results by 20 swipes at least 25% of the time', () => {
    const people = play(deck => car => (has(car, TRAITS[deck % TRAITS.length]!) ? 0.75 : 0.2));
    expect(found(people)).toBeGreaterThanOrEqual(0.25);
    expect(checked(people)).toBeGreaterThanOrEqual(0.4);
  }, 30_000);

  it('with the taste of one of the first three testers, gets results as often as before', () => {
    const truckOrSuv = (car: TasteCar) => car.body === 'truck' || car.body.endsWith('-suv');
    // Sporty cars, and rugged trucks and SUVs.
    const first = play(
      () => car => (has(car, 'sporty') || (has(car, 'rugged') && truckOrSuv(car)) ? 0.85 : 0.2)
    );
    // SUVs of any kind, and nothing else.
    const second = play(() => car => (car.body.endsWith('-suv') ? 0.6 : 0.05));
    // Full-size trucks.
    const third = play(() => car => (car.body === 'truck' && car.size === 'large' ? 0.95 : 0.2));
    expect(found(first)).toBeGreaterThanOrEqual(0.25);
    expect(found(second)).toBeGreaterThanOrEqual(0.6);
    expect(found(third)).toBeGreaterThanOrEqual(0.15);
    expect(checked(first)).toBeGreaterThanOrEqual(0.33);
    expect(checked(second)).toBeGreaterThanOrEqual(0.65);
    expect(checked(third)).toBeGreaterThanOrEqual(0.22);
  }, 30_000);
});

describe('a catalog of 150 cars', () => {
  const random = randomFrom(42);
  const one = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]!;
  const priced = (startsAt: number) => ({ startsAt, price: priceBand(startsAt) });
  const many: TasteCar[] = Array.from({ length: 150 }, (_, i) => ({
    id: `car-${i}`,
    make: `Make ${i % 25}`,
    model: `Model ${i}`,
    body: BODY_STYLES[i % BODY_STYLES.length]!,
    size: one(SIZES),
    ...priced(one([24_000, 37_000, 55_000, 90_000])),
    fuels: [one(FUELS)],
    traits: [...new Set([one(TRAITS), one(TRAITS), one(TRAITS)])],
  }));
  const people = decks.map(deck => {
    const { loves, chance } = fan(deck);
    const shuffled = (all: TasteCar[], seed: number, answers: Answer[]) => {
      const seen = new Set(answers.map(({ car }) => car.id));
      const left = all.filter(car => !seen.has(car.id));
      return left[Math.floor(randomFrom(seed + answers.length * 7919)() * left.length)];
    };
    return {
      loves,
      answers: simulate(many, deck * 977 + 3, 80, chance),
      random: simulate(many, deck * 977 + 3, 20, chance, shuffled),
    };
  });
  /** The share of suggestions in their styles. No result yet counts as none right. */
  const right = (answers: Answer[], loves: BodyStyle[]) => {
    const suggested = results(many, answers).flatMap(style => style.suggestions);
    return suggested.length
      ? share(
          suggested.map(({ car }) => ({ car, liked: true })),
          loves
        )
      : 0;
  };

  it('keeps narrowing while there are cars left in their styles', () => {
    // Someone who likes one style has seen most of its 15 cars by swipe 30, so it can't go on.
    const several = people.filter(p => p.loves.length > 1);
    const between = (from: number, to: number) =>
      average(several.map(p => share(p.answers.slice(from, to), p.loves)));
    expect(between(10, 20)).toBeGreaterThan(between(0, 10));
    expect(between(20, 30)).toBeGreaterThan(between(10, 20));
  });

  it('suggests better than a random deck, and no worse with more swipes', () => {
    const at = (n: number) => average(people.map(p => right(p.answers.slice(0, n), p.loves)));
    expect(at(20)).toBeGreaterThan(average(people.map(p => right(p.random, p.loves))));
    expect(at(40)).toBeGreaterThanOrEqual(at(20));
    expect(at(80)).toBeGreaterThanOrEqual(at(40));
  });
});

describe('results', () => {
  const car = (id: string) => cars.find(item => item.id === id)!;
  const answer = (liked: boolean, ...list: string[]) => list.map(id => ({ car: car(id), liked }));
  const trucks = answer(true, 'ford-f-150', 'ram-1500', 'toyota-tacoma', 'ford-maverick');
  const others = cars.filter(({ body }) => body !== 'truck').map(({ id }) => id);
  const likesTrucks = [...answer(false, ...others.slice(0, 9)), ...trucks];

  it('names the style, its liked cars and only unseen suggestions, with a reason', () => {
    const [style, ...rest] = results(cars, likesTrucks);
    expect(rest).toEqual([]);
    expect(style).toMatchObject({
      group: { kind: 'body', value: 'truck' },
      seen: 4,
      liked: trucks.map(t => t.car),
      shown: trucks.map(t => t.car),
    });
    const swiped = trucks.map(({ car }) => car.id);
    expect(style!.suggestions.map(s => s.car.id).sort()).toEqual(
      cars
        .filter(({ body, id }) => body === 'truck' && !swiped.includes(id))
        .map(({ id }) => id)
        .sort()
    );
    for (const { traits, like } of style!.suggestions) {
      for (const trait of traits) expect(like!.traits).toContain(trait);
    }
  });

  it('names SUVs together with up to two other styles', () => {
    const some = (count: number, ...bodies: BodyStyle[]) =>
      bodies.flatMap(body => cars.filter(car => car.body === body).slice(0, count));
    const suvs = ['large-suv', 'compact-suv', 'off-road-suv'] as const;
    const swipes = (...also: BodyStyle[]) => [
      ...some(1, ...BODY_STYLES)
        .filter(({ body }) => !suvs.some(suv => suv === body) && !also.includes(body))
        .map(car => ({ car, liked: false })),
      ...some(3, ...suvs, ...also).map(car => ({ car, liked: true })),
    ];
    for (const also of [['truck'], ['sedan', 'minivan'], ['wagon', 'coupe']] as BodyStyle[][]) {
      const named = favorites(swipes(...also)).map(({ value }) => value);
      expect(named.sort()).toEqual([...suvs, ...also].sort());
    }
  });

  it('names a look that crosses body styles, and suggests cars with it from any style', () => {
    const styles = new Set<string>();
    const sporty = cars.filter(
      car => car.traits.includes('sporty') && !styles.has(car.body) && styles.add(car.body)
    );
    const plain = cars.filter(car => !car.traits.includes('sporty')).filter((_, i) => i % 3 === 0);
    const look = [
      ...plain.slice(0, 13).map(car => ({ car, liked: false })),
      ...sporty.map(car => ({ car, liked: true })),
    ];
    const [group, ...rest] = results(cars, look);
    expect(rest).toEqual([]);
    expect(group).toMatchObject({ group: { kind: 'trait', value: 'sporty' }, liked: sporty });
    const suggested = group!.suggestions.map(({ car }) => car);
    for (const car of suggested) expect(car.traits).toContain('sporty');
    expect(new Set(suggested.map(car => car.body)).size).toBeGreaterThan(1);
  });

  it('finds nothing in liking everything, passing on everything, or no swipes', () => {
    expect(favorites(answer(true, ...others.slice(0, 20)))).toEqual([]);
    expect(favorites(answer(false, ...others.slice(0, 20)))).toEqual([]);
    expect(leadingStyles([])).toEqual({ styles: [], evidence: 0 });
  });

  it('finds the look they liked most, and counts the others', () => {
    const swiped = cars.slice(0, 7).map((car, i) => ({
      car: { ...car, traits: [i < 3 ? ('practical' as const) : ('understated' as const)] },
      liked: i < 3,
    }));
    expect(looks(swiped)).toEqual({
      top: 'practical',
      seen: [
        { trait: 'practical', liked: 3, seen: 3 },
        { trait: 'understated', liked: 0, seen: 4 },
      ],
    });
    // Two cars are too few to say anything.
    expect(looks(swiped.slice(1)).top).toBeUndefined();
    // Nor does liking everything, or nothing, say which look.
    for (const liked of [true, false]) {
      expect(looks(cars.slice(0, 20).map(car => ({ car, liked }))).top).toBeUndefined();
    }
    expect(looks([])).toEqual({ top: undefined, seen: [] });
  });

  describe('what stood out, when no pattern is clear', () => {
    const named = (answers: Answer[]) =>
      standouts(answers).map(({ group, liked, seen }) => [
        group.kind === 'suv'
          ? 'suv'
          : group.kind === 'body' && group.size
            ? `${group.size} trucks`
            : group.value,
        liked,
        seen,
      ]);
    const pick = (count: number, fits: (car: TasteCar) => boolean) =>
      cars.filter(fits).slice(0, count);
    const swipe = (liked: boolean, list: TasteCar[]) => list.map(car => ({ car, liked }));
    const has = (trait: Trait) => (car: TasteCar) => car.traits.includes(trait);
    const suv = (car: TasteCar) => car.body.endsWith('-suv');

    it('names two separate tastes, as one tester had', () => {
      const sporty = pick(5, car => has('sporty')(car) && !has('rugged')(car));
      const rugged = pick(8, car => has('rugged')(car) && !has('sporty')(car));
      const plain = pick(7, car => !has('sporty')(car) && !has('rugged')(car));
      const answers = [
        ...swipe(true, [...sporty, ...rugged.slice(0, 5)]),
        ...swipe(false, [...rugged.slice(5), ...plain]),
      ];
      expect(named(answers)).toEqual([
        ['sporty', 5, 5],
        ['rugged', 5, 8],
      ]);
    });

    it('names SUVs as one thing, as another tester liked them', () => {
      const suvs = (['large-suv', 'compact-suv', 'off-road-suv'] as const).flatMap(body =>
        swipe(
          true,
          pick(4, car => car.body === body)
        ).map((answer, i) => ({
          ...answer,
          liked: i < 2,
        }))
      );
      const answers = [
        ...suvs,
        ...swipe(
          false,
          pick(9, car => !suv(car))
        ),
      ];
      expect(named(answers)).toEqual([['suv', 6, 12]]);
    });

    it('names full-size trucks apart from midsize ones, as a third tester liked them', () => {
      const byId = (ids: string) => ids.split(' ').map(id => cars.find(car => car.id === id)!);
      const answers = [
        ...swipe(
          true,
          byId(
            'ford-f-150 kia-telluride toyota-crown-signia gmc-sierra-1500 chevrolet-silverado-1500 ' +
              'volvo-xc90 toyota-tundra'
          )
        ),
        ...swipe(
          false,
          byId(
            'honda-cr-v toyota-gr86 tesla-model-3 honda-odyssey ford-mustang-convertible ' +
              'jeep-wrangler volkswagen-golf-gti toyota-grand-highlander jeep-gladiator ' +
              'bmw-4-series-convertible volvo-v90-cross-country toyota-tacoma ford-ranger'
          )
        ),
      ];
      // All trucks together were only 4 of 7, which didn't stand out.
      expect(named(answers)).toEqual([['large trucks', 4, 4]]);
    });

    it('says trucks, not a size, for someone who liked trucks of every size', () => {
      const truck = (size: TasteCar['size']) => (car: TasteCar) =>
        car.body === 'truck' && car.size === size;
      const answers = [
        ...swipe(true, [...pick(3, truck('large')), ...pick(3, truck('midsize'))]),
        ...swipe(
          false,
          pick(14, car => car.body !== 'truck')
        ),
      ];
      expect(named(answers)).toEqual([['truck', 6, 6]]);
    });

    it('is nothing for someone who liked everything, nothing, or only two cars', () => {
      const some = pick(20, () => true);
      expect(standouts([])).toEqual([]);
      expect(standouts(swipe(true, some))).toEqual([]);
      expect(standouts(swipe(false, some))).toEqual([]);
      expect(standouts([...swipe(true, some.slice(0, 2)), ...swipe(false, some.slice(2))])).toEqual(
        []
      );
    });
  });

  it('suggests by the price itself, not only its range', () => {
    const at = (id: string, startsAt: number, body: BodyStyle = 'sedan'): TasteCar => ({
      id,
      make: id,
      model: id,
      body,
      size: 'midsize',
      startsAt,
      price: priceBand(startsAt),
      fuels: ['gas'],
      traits: ['sleek'],
    });
    const swiped = [44_000, 43_500, 44_500].map((price, i) => ({
      car: at(`liked-${i}`, price),
      liked: true,
    }));
    const passed = [31_000, 32_000, 33_000].map((price, i) => ({
      car: at(`passed-${i}`, price),
      liked: false,
    }));
    const score = scorer([...swiped, ...passed]);
    // Just over the line into the next range, but far closer than the bottom of the same one.
    expect(score(at('near', 45_500))).toBeGreaterThan(score(at('far', 31_500)));
  });

  it('suggests a car marked for it after others that fit as well, but still suggests it', () => {
    const twin = { ...car('subaru-impreza'), id: 'twin' };
    const last = { ...twin, id: 'a-last', suggestLast: true as const };
    const liked = answer(true, 'toyota-corolla');
    const found = guesses([last, twin], liked).map(({ car }) => car.id);
    expect(found).toEqual(['twin', 'a-last']);
  });

  it('can guess without a pattern, but not from passes alone or once every car is seen', () => {
    const mixed = [...answer(true, 'ford-bronco'), ...answer(false, 'honda-civic', 'kia-carnival')];
    const found = guesses(cars, mixed);
    expect(found).toHaveLength(4);
    for (const { car } of found) expect(mixed.map(m => m.car)).not.toContain(car);
    expect(guesses(cars, answer(false, 'honda-civic', 'kia-carnival'))).toEqual([]);
    expect(
      guesses(
        cars,
        cars.map((car, i) => ({ car, liked: i % 2 === 0 }))
      )
    ).toEqual([]);
  });

  it('are due as soon as they are clear, and at 20 swipes at the latest', () => {
    expect(resultsDue(likesTrucks.slice(0, 11), null)).toBe(false);
    expect(resultsDue(likesTrucks, null)).toBe(true);
    expect(resultsDue(answer(false, ...others.slice(0, 19)), null)).toBe(false);
    expect(resultsDue(answer(false, ...others.slice(0, 20)), null)).toBe(true);
  });

  it('wait ten more swipes for someone who keeps going', () => {
    const more = (n: number) => [...likesTrucks, ...answer(false, ...others.slice(9, 9 + n))];
    expect(resultsDue(more(0), 13)).toBe(false);
    expect(resultsDue(more(9), 13)).toBe(false);
    expect(resultsDue(more(10), 13)).toBe(true);
  });

  it('come sooner if there was no pattern before and now there is', () => {
    const passes = answer(false, ...others.slice(0, 20));
    expect(resultsDue([...passes, ...trucks.slice(0, 2)], 20)).toBe(false);
    expect(resultsDue([...passes, ...trucks], 20)).toBe(true);
  });

  it('stay once found, even if later swipes muddy them', () => {
    const muddied = [...likesTrucks, ...answer(true, ...others.slice(9, 20))];
    expect(favorites(muddied).length).toBeGreaterThan(0);
  });
});
