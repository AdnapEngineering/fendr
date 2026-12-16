import { useState, type ComponentProps } from 'react';
import type { Car } from '../lib/catalog';
import { Silhouette } from './Silhouette';

/**
 * A car's photo over the silhouette of its body style, which shows until the photo is in, or stays
 * if it can't load, as for a car first seen offline. The box around it sets the size.
 */
export function CarPhoto({
  car,
  show = true,
  onLoad,
  onError,
  ...img
}: {
  car: Car;
  /** Whether to ask for the photo yet. */
  show?: boolean;
} & Omit<ComponentProps<'img'>, 'src' | 'alt' | 'width' | 'height'>) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <div
        className="absolute inset-0 grid place-items-center text-white/40"
        {...(failed && { role: 'img', 'aria-label': `${car.photoAlt} (the photo did not load)` })}
      >
        <Silhouette body={car.body} className="w-1/2" />
      </div>
      {show && !failed && (
        <img
          {...img}
          src={car.photoUrl}
          alt={car.photoAlt}
          width={car.photo.width}
          height={car.photo.height}
          onLoad={onLoad}
          onError={event => {
            setFailed(true);
            onError?.(event);
          }}
        />
      )}
    </>
  );
}
