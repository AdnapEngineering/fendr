import type { Car } from '../lib/catalog';
import { BODY_LABELS, yearsLabel } from '../lib/labels';

/** Every car with its full photo credit. */
export function CarList({ cars }: { cars: Car[] }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-12">
      <h1 className="text-3xl font-extrabold tracking-tight">Cars and photo credits</h1>
      <p className="mt-2 max-w-prose">
        Fendr has {cars.length} cars sold new in the US since 2016. Photos are from Wikimedia
        Commons and have been resized. Each keeps its own license.
      </p>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2">
        {cars.map(({ photo, ...car }) => (
          <li key={car.id} className="flex gap-4">
            <img
              className="h-20 w-30 shrink-0 rounded-md object-cover"
              src={car.photoUrl}
              alt={car.photoAlt}
              width={120}
              height={80}
              loading="lazy"
            />
            <div className="min-w-0 text-sm leading-snug">
              <h2 className="text-lg leading-tight font-bold">
                {car.make} {car.model}
              </h2>
              <p>
                {BODY_LABELS[car.body]}, {yearsLabel(car)}
              </p>
              <p className="mt-1 text-slate">
                Photo by {photo.author}:{' '}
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
              </p>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
