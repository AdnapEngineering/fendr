import { priceLabel } from '../lib/labels';
import { PRICES, togglePrice, type Price } from '../lib/prices';

/** Which prices to suggest cars at. Any number of them, or none for any price. */
export function PriceFilter({
  prices,
  onChange,
}: {
  prices: Price[];
  onChange: (prices: Price[]) => void;
}) {
  const choice = (label: string, pressed: boolean, next: Price[]) => (
    <button
      key={label}
      type="button"
      aria-pressed={pressed}
      onClick={() => onChange(next)}
      className={`min-h-11 rounded-lg border-2 border-white px-3 pt-0.5 font-semibold whitespace-nowrap ${
        pressed ? 'bg-white text-asphalt' : ''
      }`}
    >
      {label}
    </button>
  );
  return (
    <fieldset className="mb-10">
      <legend className="font-semibold">Starting price</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {choice('Any price', !prices.length, [])}
        {PRICES.map(price =>
          choice(priceLabel(price), prices.includes(price), togglePrice(prices, price))
        )}
      </div>
    </fieldset>
  );
}
