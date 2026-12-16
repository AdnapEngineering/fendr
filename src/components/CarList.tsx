import type { Car } from '../lib/catalog';
import { BODY_LABELS, priceLabel, yearsLabel } from '../lib/labels';

function PhotoCredit({ photo }: { photo: Car['photo'] }) {
  return (
    <p className="mt-2 text-xs text-ink-soft">
      Photo by {photo.author},{' '}
      <a className="underline" href={photo.sourceUrl}>
        source
      </a>
      ,{' '}
      {photo.licenseUrl ? (
        <a className="underline" href={photo.licenseUrl}>
          {photo.license}
        </a>
      ) : (
        photo.license
      )}
      , resized
    </p>
  );
}

export function CarList({ cars }: { cars: Car[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {cars.map((car, index) => (
        <li key={car.id} className="overflow-hidden rounded-2xl bg-card shadow-sm">
          <img
            className="h-auto w-full"
            src={car.photoUrl}
            alt={car.photoAlt}
            width={car.photo.width}
            height={car.photo.height}
            loading={index < 3 ? 'eager' : 'lazy'}
          />
          <div className="p-4">
            <h2 className="text-xl font-bold">
              {car.make} {car.model}
            </h2>
            <p className="text-sm">
              {BODY_LABELS[car.body]}, {yearsLabel(car)}, {priceLabel(car.price).toLowerCase()}
            </p>
            <PhotoCredit photo={car.photo} />
          </div>
        </li>
      ))}
    </ul>
  );
}
