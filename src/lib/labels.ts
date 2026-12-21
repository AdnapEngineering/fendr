import type { BodyStyle, Car, Fuel, Size, Trait } from './catalog';
import type { Group, Standout } from './taste';

export const BODY_LABELS: Record<BodyStyle, string> = {
  'compact-suv': 'Compact SUV',
  'large-suv': 'Large SUV',
  'off-road-suv': 'Off-road SUV',
  truck: 'Truck',
  sedan: 'Sedan',
  hatchback: 'Hatchback',
  coupe: 'Coupe',
  convertible: 'Convertible',
  wagon: 'Wagon',
  minivan: 'Minivan',
};

/** Sizes in the words US truck buyers use. Only trucks are named by size. */
const TRUCK_SIZES: Record<Size, string> = {
  small: 'compact',
  midsize: 'midsize',
  large: 'full-size',
};

/** A body style in the middle of a sentence: "off-road SUVs". */
export const bodyPlural = (body: BodyStyle): string => {
  const label = BODY_LABELS[body];
  return `${label.charAt(0).toLowerCase()}${label.slice(1)}s`;
};

/** "a", "a and b", "a, b and c". */
export const listed = (items: string[], word = 'and'): string =>
  [items.slice(0, -1).join(', '), items.at(-1)].filter(Boolean).join(` ${word} `);

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Why a car is suggested: "Boxy and rugged, like the Jeep Wrangler". */
export function reasonLabel(
  traits: Trait[],
  like: Pick<Car, 'make' | 'model'> | undefined
): string | undefined {
  if (!like || !traits.length) return undefined;
  return `${sentence(listed(traits))}, like the ${like.make} ${like.model}`;
}

/** A group as a sign or heading names it: "Off-road SUV", "Full-size truck", "Sporty", "Under $30k". */
export function groupLabel(group: Group): string {
  if (group.kind === 'body' && group.size) {
    return sentence(`${TRUCK_SIZES[group.size]} ${BODY_LABELS[group.value].toLowerCase()}`);
  }
  if (group.kind === 'body') return BODY_LABELS[group.value];
  if (group.kind === 'trait') return sentence(group.value);
  return priceLabel(group.value);
}

/** "Sporty", for a list of looks. */
export const lookLabel = (trait: Trait): string => sentence(trait);

/** Who someone is at the wheel, by the look they liked most. Written to fit "you" and "they". */
export const PERSONALITIES: Record<Trait, { name: string; line: string }> = {
  sporty: {
    name: 'The Driver',
    line: 'Fun first, sensible second. The long way home counts as a feature.',
  },
  rugged: {
    name: 'The Explorer',
    line: 'Ready to leave the pavement, even if it’s mostly for groceries.',
  },
  boxy: {
    name: 'The Straight Shooter',
    line: 'Right angles, big windows and no apologies.',
  },
  sleek: {
    name: 'The Stylist',
    line: 'Smooth lines matter. So does one last look back in the parking lot.',
  },
  luxurious: {
    name: 'The Lounger',
    line: 'Good seats, a quiet cabin and no hurry.',
  },
  practical: {
    name: 'The Planner',
    line: 'Room for everyone and everything, and a place for every cup.',
  },
  retro: {
    name: 'The Nostalgic',
    line: 'They don’t make them like that anymore, except when they do.',
  },
  futuristic: {
    name: 'The Early Adopter',
    line: 'If it looks like it’s from ten years from now, good.',
  },
  understated: {
    name: 'The Quiet Type',
    line: 'Nothing to prove, and no need to mention it.',
  },
};

const PRICED_CARS = {
  1: 'cars that start under $30k',
  2: 'cars that start at $30k to $45k',
  3: 'cars that start at $45k to $70k',
  4: 'cars that start over $70k',
} as const;

/** A group in the middle of a sentence: "off-road SUVs", "full-size trucks", "sporty cars". */
export function groupPlural(group: Group): string {
  if (group.kind === 'body' && group.size) {
    return `${TRUCK_SIZES[group.size]} ${bodyPlural(group.value)}`;
  }
  if (group.kind === 'body') return bodyPlural(group.value);
  if (group.kind === 'trait') return `${group.value} cars`;
  return PRICED_CARS[group.value];
}

/** A standout in the middle of a sentence: "SUVs", "full-size trucks", "sporty cars". */
export const standoutPlural = (group: Standout['group']): string =>
  group.kind === 'suv' ? 'SUVs' : groupPlural(group);

/**
 * What stood out, as plain counts: "5 of 5 sporty cars and 5 of 8 rugged cars", or "6 of 11 SUVs and
 * none of the 9 other cars" when they liked nothing else.
 */
export function standoutsLabel(found: Standout[], all: { liked: number; seen: number }): string {
  const parts = found.map(
    ({ group, liked, seen }) => `${liked} of ${seen} ${standoutPlural(group)}`
  );
  const [only] = found;
  const others = all.seen - (only?.seen ?? 0);
  if (found.length === 1 && only!.liked === all.liked && others > 1) {
    parts.push(`none of the ${others} other cars`);
  }
  return listed(parts);
}

/** The US model years of the generation shown: "2021 to now", "2017 to 2020" or "2019". */
export function yearsLabel({ firstYear, lastYear }: Pick<Car, 'firstYear' | 'lastYear'>): string {
  if (lastYear === null) return `${firstYear} to now`;
  return firstYear === lastYear ? `${firstYear}` : `${firstYear} to ${lastYear}`;
}

const PRICES = { 1: 'Under $30k', 2: '$30k to $45k', 3: '$45k to $70k', 4: 'Over $70k' } as const;

/** What the price means: today's for a car still sold new, the original one for the rest. */
export const priceTerm = ({ lastYear }: Pick<Car, 'lastYear'>): string =>
  lastYear === null ? 'Starts around' : 'Price when new';

/**
 * A starting price to the hundred: "$41,600". Rounded down, so that one just under $30,000 never
 * looks as if it were in the next range.
 */
export const startLabel = ({ startsAt }: Pick<Car, 'startsAt'>): string =>
  `$${(Math.floor(startsAt / 100) * 100).toLocaleString('en-US')}`;

/** The range a starting price falls in. */
export const priceLabel = (price: Car['price']): string => PRICES[price];

/** "Gas", "Gas or hybrid", "Gas, hybrid or plug-in": short enough for one line on a small phone. */
export function fuelLabel(fuels: Fuel[]): string {
  const names = fuels.map(fuel =>
    fuel === 'plug-in hybrid' && fuels.includes('hybrid') ? 'plug-in' : fuel
  );
  return sentence(listed(names, 'or'));
}

/** Splits a long name into its two most even lines; a short one stays whole. */
export function nameLines(name: string): string[] {
  const words = name.split(' ');
  if (name.length <= 12 || words.length === 1) return [name];
  const splits = words
    .slice(1)
    .map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const longest = (lines: string[]) => Math.max(...lines.map(line => line.length));
  return splits.reduce((best, lines) => (longest(lines) < longest(best) ? lines : best));
}
