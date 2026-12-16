import { useEffect, useRef } from 'react';
import type { Car } from '../lib/catalog';
import { BODY_LABELS, fuelLabel, priceLabel, priceTerm, yearsLabel } from '../lib/labels';
import { button } from './buttons';
import { CarPhoto } from './CarPhoto';

/** Everything we know about a car, for comparing the ones in the results. The deck shows less. */
export function CarDetails({ car, onClose }: { car: Car; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Opening it this way keeps focus inside, and Escape closes it.
  useEffect(() => {
    dialog.current?.showModal();
    // Otherwise it goes to the first link, which is the photo credit.
    dialog.current?.focus();
  }, []);

  const facts = [
    ['Body style', BODY_LABELS[car.body]],
    ['Sold new', yearsLabel(car)],
    [priceTerm(car), priceLabel(car.price)],
    ['Runs on', fuelLabel(car.fuels)],
    ['Seats, at most', String(car.seats)],
  ];
  const { author, license, sourceUrl } = car.photo;
  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-labelledby="details-name"
      onClose={onClose}
      // The dialog has no padding, so a tap on the dialog itself landed outside its contents.
      onClick={event => event.target === event.currentTarget && dialog.current?.close()}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-[26rem] overflow-y-auto overscroll-contain rounded-t-sign bg-guide text-white outline-none! backdrop:bg-black/60 sm:mb-auto sm:rounded-b-sign"
    >
      <div className="relative aspect-[12/7] overflow-hidden bg-slate">
        <CarPhoto car={car} className="absolute inset-x-0 top-1/2 h-auto w-full -translate-y-1/2" />
      </div>
      <div className="px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <h2 id="details-name" className="leading-none">
          <span className="block font-semibold">{car.make} </span>
          <span className="mt-1 block text-3xl leading-none font-extrabold tracking-tight">
            {car.model}
          </span>
        </h2>
        <dl className="mt-4 divide-y divide-white/25">
          {facts.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-2">
              <dt className="shrink-0">{label}</dt>
              <dd className="text-right font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-sm">
          {car.photoYear} model shown.{' '}
          <a href={sourceUrl} className="inline-block py-3 underline">
            Photo: {author}, {license}
          </a>
        </p>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className={`${button} mt-2 w-full`}
        >
          Close
        </button>
      </div>
    </dialog>
  );
}
