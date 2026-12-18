import type { Car } from './catalog';

export type Price = Car['price'];
export const PRICES: Price[] = [1, 2, 3, 4];
const KEY = 'fendr:prices';
/** The last choice, where storage is blocked. It lasts while the page is open. */
let unsaved: Price[] = [];

/** The cars at these prices, or every car if none is chosen. */
export const atPrices = <T extends { price: Price }>(cars: T[], prices: Price[]): T[] =>
  prices.length ? cars.filter(car => prices.includes(car.price)) : cars;

/** Adds a price to the chosen ones, or takes it out, cheapest first. */
export const togglePrice = (prices: Price[], price: Price): Price[] =>
  PRICES.filter(each => prices.includes(each) !== (each === price));

/** The prices chosen last time on this device. None if there are none. */
export function readPrices(): Price[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? PRICES.filter(price => saved.includes(price)) : [];
  } catch {
    return unsaved;
  }
}

export function savePrices(prices: Price[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prices));
    unsaved = [];
  } catch {
    unsaved = prices;
  }
}
