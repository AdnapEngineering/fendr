import { memo } from 'react';
import type { Car } from '../lib/catalog';
import { BODY_LABELS, fuelLabel, priceLabel, priceTerm, yearsLabel } from '../lib/labels';
import { LikeIcon, PassIcon } from './icons';

/** A line on the sign. A roomy one only shows on screens tall enough to hold it. */
function Fact({ label, value, roomy }: { label: string; value: string; roomy?: boolean }) {
  return (
    <div className={`items-baseline justify-between gap-4 ${roomy ? 'hidden tall:flex' : 'flex'}`}>
      <dt>{label}</dt>
      <dd className="text-right font-bold">{value}</dd>
    </div>
  );
}

/**
 * The photo keeps its own shape so no car is cropped, and the sign takes the rest of the card. On a
 * short screen a tall photo gives up some sky and road to keep the whole sign in view.
 */
export const CarCard = memo(function CarCard({
  car,
  showPhoto,
  urgent,
  onPhoto,
}: {
  car: Car;
  showPhoto: boolean;
  /** Asks the browser to fetch this photo before any other. */
  urgent: boolean;
  onPhoto: () => void;
}) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-sign bg-guide shadow-[0_10px_24px_-12px_rgb(43_49_54/0.6)]">
      <div
        className="relative min-h-0 w-full shrink bg-slate"
        style={{ aspectRatio: `${car.photo.width} / ${car.photo.height}` }}
      >
        {showPhoto && (
          <img
            className="absolute inset-0 size-full object-cover"
            src={car.photoUrl}
            alt={car.photoAlt}
            width={car.photo.width}
            height={car.photo.height}
            fetchPriority={urgent ? 'high' : 'low'}
            draggable={false}
            onLoad={onPhoto}
            onError={onPhoto}
          />
        )}
        {/* --drag runs from -1, a pass, to 1, a like. DeckCard sets it while the finger moves. */}
        <div
          style={{ opacity: 'calc(var(--drag, 0) * 1.3 - 0.3)' }}
          className="absolute top-4 left-4 grid size-20 place-items-center rounded-full border-4 border-white bg-guide text-white"
          aria-hidden="true"
        >
          <LikeIcon className="size-10" />
        </div>
        <div
          style={{ opacity: 'calc(var(--drag, 0) * -1.3 - 0.3)' }}
          className="absolute top-6 right-6 grid size-16 rotate-45 place-items-center rounded-lg border-4 border-asphalt bg-caution text-asphalt"
          aria-hidden="true"
        >
          <PassIcon className="size-9 -rotate-45" />
        </div>
      </div>
      <div className="guide-sign flex shrink-0 grow flex-col px-6 pt-5 pb-5">
        <h2 className="leading-none">
          <span className="block text-lg font-semibold">{car.make} </span>
          <span className="mt-1 block text-[2.125rem] leading-[1.05] tall:text-[2.625rem] font-extrabold tracking-tight text-balance">
            {car.model}
          </span>
        </h2>
        <dl className="mt-3 text-[1.0625rem] leading-snug tall:mt-5 tall:grid tall:gap-1.5 tall:text-lg">
          <Fact label={BODY_LABELS[car.body]} value={yearsLabel(car)} />
          <Fact label={priceTerm(car)} value={priceLabel(car.price)} />
          <Fact label="Seats, at most" value={String(car.seats)} roomy />
          <Fact label="Runs on" value={fuelLabel(car.fuels)} roomy />
        </dl>
        <p className="mt-auto pt-3 text-xs leading-tight">
          {car.photoYear} model shown. Photo: {car.photo.author}, {car.photo.license}
        </p>
      </div>
    </div>
  );
});
