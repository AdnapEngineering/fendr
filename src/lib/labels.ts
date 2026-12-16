import type { BodyStyle, Car, Fuel } from './catalog';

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

/** The US model years of the generation shown: "2021 to now", "2017 to 2020" or "2019". */
export function yearsLabel({ firstYear, lastYear }: Pick<Car, 'firstYear' | 'lastYear'>): string {
  if (lastYear === null) return `${firstYear} to now`;
  return firstYear === lastYear ? `${firstYear}` : `${firstYear} to ${lastYear}`;
}

const PRICES = { 1: 'Under $30k', 2: '$30k to $45k', 3: '$45k to $70k', 4: 'Over $70k' } as const;

/** What the price means: today's for a car still sold new, the original one for the rest. */
export const priceTerm = ({ lastYear }: Pick<Car, 'lastYear'>): string =>
  lastYear === null ? 'Starts around' : 'Price when new';

/** Rough starting price. */
export const priceLabel = (price: Car['price']): string => PRICES[price];

/** "Gas", "Gas or hybrid", "Gas, hybrid or diesel". */
export function fuelLabel(fuels: Fuel[]): string {
  const text = [fuels.slice(0, -1).join(', '), fuels.at(-1)].filter(Boolean).join(' or ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}
