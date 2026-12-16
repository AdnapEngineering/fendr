import { memo, type CSSProperties, type ReactNode } from 'react';
import type { Car } from '../lib/catalog';
import {
  BODY_LABELS,
  fuelLabel,
  nameLines,
  priceLabel,
  priceTerm,
  yearsLabel,
} from '../lib/labels';
import { Silhouette } from './Silhouette';
import { LikeSign, PassSign } from './signs';

/** The shape of the space for a photo, at its tallest. The same as aspect-[12/7] below. */
const PHOTO_SPACE = 12 / 7;

/** A line on the sign. A roomy one only shows on screens tall enough to hold it. */
function Fact({ label, value, roomy }: { label: string; value: string; roomy?: boolean }) {
  return (
    <div className={`items-baseline justify-between gap-3 ${roomy ? 'hidden tall:flex' : 'flex'}`}>
      <dt className="whitespace-nowrap">{label}</dt>
      <dd className="text-right font-bold">{value}</dd>
    </div>
  );
}

/**
 * A highway sign with the body style on its exit tab. Every photo gets the same space, so the sign
 * is the same height on every card. Photos taller than the space
 * give up some sky and road. Wider ones are shown whole, over a blurred copy that fills what they
 * leave, so no car loses its nose or tail.
 */
export const CarCard = memo(function CarCard({
  car,
  showPhoto,
  urgent,
  hint,
  onPhoto,
}: {
  car: Car;
  showPhoto: boolean;
  /** Asks the browser to fetch this photo before any other. */
  urgent: boolean;
  /** Leans each way once, to show a first visitor what a swipe does. */
  hint: boolean;
  onPhoto: () => void;
}) {
  const lines = nameLines(car.model);
  return (
    <div className={`flex h-full flex-col ${hint ? 'hint' : ''}`}>
      {/* Every tab is the same width, so the next card's stays hidden behind this one. */}
      <p className="ml-auto flex h-9 w-42 shrink-0 items-center justify-center gap-2 rounded-t-xl bg-guide pt-1 font-bold text-white">
        <Silhouette body={car.body} className="mb-1 h-4" />
        {BODY_LABELS[car.body]}
      </p>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-sign rounded-tr-none bg-guide shadow-[0_3px_10px_rgb(0_0_0/0.3)]">
        <div className="relative aspect-[12/7] min-h-0 w-full shrink overflow-hidden bg-slate">
          {showPhoto && (
            <>
              {car.photo.width / car.photo.height > PHOTO_SPACE && (
                <img
                  className="absolute inset-0 size-full scale-110 object-cover blur-md"
                  src={car.photoUrl}
                  alt=""
                  draggable={false}
                />
              )}
              <img
                className="absolute inset-x-0 top-1/2 h-auto w-full -translate-y-1/2"
                src={car.photoUrl}
                alt={car.photoAlt}
                width={car.photo.width}
                height={car.photo.height}
                fetchPriority={urgent ? 'high' : 'low'}
                draggable={false}
                onLoad={onPhoto}
                onError={onPhoto}
              />
            </>
          )}
        </div>
        <div className="guide-sign flex shrink-0 grow flex-col overflow-hidden px-6 pt-5 pb-4 short:pt-4 short:pb-3 phone:px-5 phone:pt-4 phone:pb-[calc(var(--sign-button)+1.5rem)]">
          <h2 className="leading-none">
            <span className="block text-lg font-semibold phone:text-sm phone:leading-none phone-roomy:text-base phone-roomy:leading-none">
              {car.make}{' '}
            </span>
            <span className="model-name mt-1 block leading-none font-extrabold tracking-tight whitespace-nowrap short:mt-0 phone:mt-1">
              {lines.map(line => (
                <span key={line} className="inline tall:block phone:inline">
                  {line}{' '}
                </span>
              ))}
            </span>
          </h2>
          <p className="absolute top-5 right-6 text-xs short:top-4 phone:top-4 phone:right-5 phone:leading-none">
            {car.photoYear} model shown
          </p>
          <dl className="mt-auto pt-2 text-[1.0625rem] leading-snug tall:grid tall:gap-1.5 tall:text-lg short:text-base phone:gap-0 phone:pt-1 phone:text-sm phone-roomy:grid phone-roomy:gap-1 phone-roomy:text-base phone-roomy:leading-snug">
            <Fact label="Sold new" value={yearsLabel(car)} />
            <Fact label={priceTerm(car)} value={priceLabel(car.price)} />
            <Fact label="Seats, at most" value={String(car.seats)} roomy />
            <Fact label="Runs on" value={fuelLabel(car.fuels)} roomy />
          </dl>
          <p className="truncate pt-2 text-xs tall:pt-3 phone:pt-1">
            Photo: {car.photo.author}, {car.photo.license}
          </p>
          <Answer side={1} className="answer-like justify-start bg-go text-white">
            <LikeSign className="size-18 short:size-14" />
            Like
          </Answer>
          <Answer side={-1} className="answer-pass justify-end bg-caution text-asphalt">
            <PassSign className="size-13 short:size-11" />
            Pass
          </Answer>
        </div>
      </div>
    </div>
  );
});

/** What letting go will say. It covers the sign and never the photo. */
function Answer({
  side,
  className,
  children,
}: {
  side: 1 | -1;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`answer absolute inset-0 z-10 flex items-center gap-5 px-9 text-5xl leading-none font-extrabold tracking-tight ${className}`}
      style={{ '--side': side } as CSSProperties}
      aria-hidden="true"
    >
      {children}
    </div>
  );
}
