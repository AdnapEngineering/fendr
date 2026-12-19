import type { BodyStyle, Car } from '../lib/catalog';
import { BODY_LABELS, yearsLabel } from '../lib/labels';
import { AboutSign } from './About';
import { Silhouette } from './Silhouette';

const creditLink = 'inline-flex min-h-11 items-center underline';

/** Every car by body style, with its full photo credit. */
export function CarList({ cars }: { cars: Car[] }) {
  const styles = (Object.keys(BODY_LABELS) as BodyStyle[])
    .map(body => ({ body, cars: cars.filter(car => car.body === body) }))
    .filter(style => style.cars.length);
  return (
    <main className="isolate mx-auto flex w-full max-w-3xl flex-1 flex-col px-4">
      <h1 className="pt-3 text-4xl leading-none font-extrabold tracking-tight">
        Cars and photo credits
      </h1>
      <p className="mt-3 mb-8 max-w-prose">
        All {cars.length} cars in Fendr, sold new in the US since 2016. The photos come from
        Wikimedia Commons and have been resized. Each keeps its own license.
      </p>
      <AboutSign className="mb-8 max-w-[26rem]" />
      <div className="road flex-1 pt-12 pb-[max(2rem,env(safe-area-inset-bottom))]">
        {styles.map(style => (
          <section key={style.body} className="mb-10">
            <h2 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight">
              <Silhouette body={style.body} className="mb-1.5 w-14" />
              {BODY_LABELS[style.body]}
            </h2>
            <ul className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2">
              {style.cars.map(({ photo, ...car }) => (
                <li key={car.id} className="flex items-start gap-4">
                  <img
                    className="h-auto w-30 shrink-0 rounded-md"
                    src={car.photoUrl}
                    alt={car.photoAlt}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                  />
                  <div className="min-w-0 text-sm leading-snug">
                    <h3 className="text-lg leading-tight font-bold">
                      {car.make} {car.model}
                    </h3>
                    <p>Sold new {yearsLabel(car)}</p>
                    <p className="text-gravel">Photo by {photo.author}</p>
                    <p className="flex flex-wrap gap-x-3 text-gravel">
                      <a className={creditLink} href={photo.sourceUrl}>
                        Source
                      </a>
                      {photo.licenseUrl ? (
                        <a className={creditLink} href={photo.licenseUrl}>
                          {photo.license}
                        </a>
                      ) : (
                        <span className="inline-flex min-h-11 items-center">{photo.license}</span>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
