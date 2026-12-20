import { FUELS, SIZES, type Car, type Model } from './catalog';
import { priceLabel } from './labels';

/** What a filter can ask about. Deck cars and the models outside the deck both have all of it. */
export type Filterable = Pick<Car | Model, 'price' | 'seats' | 'fuels' | 'size' | 'lastYear'>;
type Option = { value: string; label: string; fits: (car: Filterable) => boolean };
type Filter = { label: string; any: string; options: Option[] };

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const prices = (value: string, label: string, ...some: Car['price'][]): Option => ({
  value,
  label,
  fits: car => some.includes(car.price),
});
const seats = (least: number): Option => ({
  value: String(least),
  label: `${least} or more`,
  fits: car => car.seats >= least,
});

/** Every filter, in the order they are shown. The values are saved, so never rename one. */
export const FILTERS = {
  price: {
    label: 'Price',
    any: 'Any price',
    options: [
      prices('to-30', priceLabel(1), 1),
      prices('to-45', 'Under $45k', 1, 2),
      prices('to-70', 'Under $70k', 1, 2, 3),
      prices('30-45', priceLabel(2), 2),
      prices('45-70', priceLabel(3), 3),
      prices('from-70', priceLabel(4), 4),
    ],
  },
  seats: {
    label: 'Seats',
    any: 'Any number',
    options: [
      // Exactly two: someone who asks for two seats wants a two-seater, not a minimum.
      { value: '2', label: '2 seats', fits: car => car.seats === 2 },
      ...[4, 5, 6, 7, 8].map(seats),
    ],
  },
  fuel: {
    label: 'Runs on',
    any: 'Anything',
    options: FUELS.map(fuel => ({
      value: fuel,
      label: sentence(fuel),
      fits: car => car.fuels.includes(fuel),
    })),
  },
  size: {
    label: 'Size',
    any: 'Any size',
    options: SIZES.map(size => ({
      value: size,
      label: sentence(size),
      fits: car => car.size === size,
    })),
  },
  sold: {
    label: 'Sold new',
    any: 'Any time',
    options: [{ value: 'now', label: 'Today', fits: car => car.lastYear === null }],
  },
} satisfies Record<string, Filter>;

export type FilterName = keyof typeof FILTERS;
export const FILTER_NAMES = Object.keys(FILTERS) as FilterName[];
/** The value chosen for each filter. One that is missing lets every car through. */
export type Chosen = Partial<Record<FilterName, string>>;

const optionOf = (name: FilterName, value: string | undefined): Option | undefined =>
  (FILTERS[name].options as Option[]).find(option => option.value === value);

/** The cars that fit every filter chosen, or every car if there is none. */
export function matching<T extends Filterable>(cars: T[], chosen: Chosen): T[] {
  const options = FILTER_NAMES.flatMap(name => optionOf(name, chosen[name]) ?? []);
  return options.length ? cars.filter(car => options.every(({ fits }) => fits(car))) : cars;
}

/** Only the choices that exist, whatever was saved. */
function known(saved: unknown): Chosen {
  if (typeof saved !== 'object' || saved === null) return {};
  const values = saved as Record<string, unknown>;
  return Object.fromEntries(
    FILTER_NAMES.flatMap(name => {
      const option = optionOf(name, String(values[name]));
      return option ? [[name, option.value]] : [];
    })
  );
}

const KEY = 'fendr:filters';
/** The last choice, where storage is blocked. It lasts while the page is open. */
let unsaved: Chosen = {};

/** The filters chosen last time on this device. */
export function readFilters(): Chosen {
  try {
    return known(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
  } catch {
    return unsaved;
  }
}

export function saveFilters(chosen: Chosen) {
  try {
    localStorage.setItem(KEY, JSON.stringify(chosen));
    unsaved = {};
  } catch {
    unsaved = chosen;
  }
}
