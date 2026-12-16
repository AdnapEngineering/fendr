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
 * A highway sign with the body style on its exit tab. The photo keeps its own shape so no car is
 * cropped, and the sign takes the rest of the card. On a short screen a tall photo gives up some
 * sky and road to keep the whole sign in view.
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
        </div>
        <div className="guide-sign flex shrink-0 grow flex-col overflow-hidden px-6 pt-5 pb-4 short:pt-4 short:pb-3">
          <h2 className="leading-none">
            <span className="block text-lg font-semibold ">{car.make} </span>
            <span
              className="model-name mt-1 block leading-none font-extrabold tracking-tight whitespace-nowrap short:mt-0"
              style={
                {
                  '--letters': car.model.length,
                  '--letters-split': Math.max(...lines.map(line => line.length)),
                  '--photo-shape': car.photo.height / car.photo.width,
                } as CSSProperties
              }
            >
              {lines.map(line => (
                <span key={line} className="inline tall:block">
                  {line}{' '}
                </span>
              ))}
            </span>
          </h2>
          <p className="absolute top-5 right-6 text-xs short:top-4">{car.photoYear} model shown</p>
          <dl className="mt-auto pt-2 text-[1.0625rem] leading-snug tall:grid tall:gap-1.5 tall:text-lg short:text-base">
            <Fact label="Sold new" value={yearsLabel(car)} />
            <Fact label={priceTerm(car)} value={priceLabel(car.price)} />
            <Fact label="Seats, at most" value={String(car.seats)} roomy />
            <Fact label="Runs on" value={fuelLabel(car.fuels)} roomy />
          </dl>
          <p className="truncate pt-2 text-xs tall:pt-3">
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
