import { BODY_STYLES, TRAITS, type BodyStyle, type Trait } from './catalog';
import { randomFrom } from './random';
import type { Group, TasteCar } from './taste';

/**
 * Made-up people who swipe in the tests and in the lab (`npm run lab`), so that both judge the taste
 * engine on the same people. Person `n` of a kind always has the same taste; the seed they swipe
 * with is up to the caller.
 */
export type Persona = {
  name: string;
  /** The cars person `n` would want. */
  likes: (person: number) => (car: TasteCar) => boolean;
  /** The groups a result should name for person `n`, if any group can. */
  groups: (person: number) => Group[];
  /** For a tester's shape, how often they liked their taste and the rest. Others are tried at both. */
  rates?: Rates;
};

/** How often someone likes a car in their taste, and a car outside it. */
export type Rates = readonly [inside: number, outside: number];
/** As clear-cut as the first tests assumed. */
export const CLEAR_CUT: Rates = [0.9, 0.1];
/**
 * Closer to the first three real testers (2026-12): one liked 4 of the 4 cars in their taste and 3 of
 * the 16 others, another 6 of 11 and none of the other 9.
 */
export const LESS_CLEAR: Rates = [0.75, 0.2];

/** How likely person `n` is to like each car. */
export function chanceOf(
  persona: Persona,
  person: number,
  [inside, outside]: Rates = persona.rates ?? CLEAR_CUT
): (car: TasteCar) => number {
  const likes = persona.likes(person);
  return car => (likes(car) ? inside : outside);
}

/** Someone who likes every car with the same chance, whatever it is. */
export const randomSwiper = (rate: number): Persona => ({
  name: `Random, likes ${Math.round(rate * 100)}%`,
  likes: () => () => false,
  groups: () => [],
  rates: [rate, rate],
});

const isSuv = (body: BodyStyle) => body.endsWith('-suv');
const SUV_STYLES = BODY_STYLES.filter(isSuv);
const body = (value: BodyStyle): Group => ({ kind: 'body', value });
const trait = (value: Trait): Group => ({ kind: 'trait', value });
const has = (car: TasteCar, value: Trait) => car.traits.includes(value);
const fullSize = (car: TasteCar) => car.body === 'truck' && car.size === 'large';
const FULL_SIZE: Group = { kind: 'body', value: 'truck', size: 'large' };

/** The one to three body styles person `n` likes. */
export function stylesOf(person: number): BodyStyle[] {
  const random = randomFrom(person * 13 + 1);
  return BODY_STYLES.map(style => ({ style, order: random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, 1 + (person % 3))
    .map(({ style }) => style);
}

/** The look person `n` likes. */
export const traitOf = (person: number): Trait => TRAITS[person % TRAITS.length]!;
/** A second look, for people who like either of two. A few get the same look twice. */
export const otherTraitOf = (person: number): Trait => TRAITS[(person * 5 + 2) % TRAITS.length]!;
/** The price range person `n` likes. Range 4 is left out: only a few best sellers in the deck have it. */
export const priceOf = (person: number) => (1 + (person % 3)) as 1 | 2 | 3;
/** A body style for someone who likes it as well as a look, chosen apart from the look. */
export const styleOf = (person: number): BodyStyle =>
  BODY_STYLES[(person * 7 + 3) % BODY_STYLES.length]!;

/** Every pair of the styles that are not SUVs, in turn, so that the results hold for no pair in particular. */
const OTHER_STYLES = BODY_STYLES.filter(style => !isSuv(style));
const PAIRS = OTHER_STYLES.flatMap((one, i) => OTHER_STYLES.slice(i + 1).map(two => [one, two]));
export const pairOf = (person: number): BodyStyle[] => PAIRS[person % PAIRS.length]!;

export const PERSONAS = {
  styles: {
    name: 'One to three body styles',
    likes: person => car => stylesOf(person).includes(car.body),
    groups: person => stylesOf(person).map(body),
  },
  anySuv: {
    name: 'Any SUV',
    likes: () => car => isSuv(car.body),
    groups: () => SUV_STYLES.map(body),
  },
  suvsAndTwo: {
    name: 'SUVs and two other styles',
    likes: person => car => isSuv(car.body) || pairOf(person).includes(car.body),
    groups: person => [...SUV_STYLES, ...pairOf(person)].map(body),
  },
  oneLook: {
    name: 'One look',
    likes: person => car => has(car, traitOf(person)),
    groups: person => [trait(traitOf(person))],
  },
  twoLooks: {
    name: 'Either of two looks',
    likes: person => car => has(car, traitOf(person)) || has(car, otherTraitOf(person)),
    groups: person => [trait(traitOf(person)), trait(otherTraitOf(person))],
  },
  onePrice: {
    name: 'One price range',
    likes: person => car => car.price === priceOf(person),
    groups: person => [{ kind: 'price', value: priceOf(person) }],
  },
  lookAndStyle: {
    name: 'A look and a body style',
    likes: person => car => has(car, traitOf(person)) || car.body === styleOf(person),
    groups: person => [trait(traitOf(person)), body(styleOf(person))],
  },
  fullSizeTrucks: {
    name: 'Full-size trucks',
    likes: () => fullSize,
    groups: () => [FULL_SIZE],
  },
  // No group can name this taste yet.
  notPlain: {
    name: 'Anything but plain',
    likes: () => car => !has(car, 'understated'),
    groups: () => [],
  },
  tester1: {
    name: 'Like tester 1: sporty, or rugged trucks and SUVs',
    likes: () => car =>
      has(car, 'sporty') || (has(car, 'rugged') && (car.body === 'truck' || isSuv(car.body))),
    groups: () => [trait('sporty'), trait('rugged'), body('truck'), ...SUV_STYLES.map(body)],
    rates: [0.85, 0.2],
  },
  tester2: {
    name: 'Like tester 2: SUVs of any kind, picky',
    likes: () => car => isSuv(car.body),
    groups: () => SUV_STYLES.map(body),
    rates: [0.6, 0.05],
  },
  tester3: {
    name: 'Like tester 3: full-size trucks',
    likes: () => fullSize,
    groups: () => [FULL_SIZE],
    rates: [0.95, 0.2],
  },
} satisfies Record<string, Persona>;
