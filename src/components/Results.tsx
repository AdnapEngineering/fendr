import { useState } from 'react';
import type { Car } from '../lib/catalog';
import { BODY_LABELS, bodyPlural, listed, priceLabel, reasonLabel } from '../lib/labels';
import { results, type Answer, type StyleResult } from '../lib/taste';
import { PassSign } from './signs';
import { Silhouette } from './Silhouette';

const button = 'min-h-12 rounded-lg bg-white px-5 pt-1 font-bold text-asphalt';
const heading = 'pt-3 text-4xl leading-none font-extrabold tracking-tight text-balance';

/** "5 of 6 off-road SUVs" */
const share = ({ liked, seen, body }: StyleResult<Car>) =>
  `${liked.length} of ${seen} ${bodyPlural(body)}`;

/** A distance sign: places on the left, how many were liked on the right. */
function StyleSign({ styles }: { styles: StyleResult<Car>[] }) {
  return (
    <div className="guide-sign z-10 mt-5 overflow-hidden rounded-sign px-6 pt-5 pb-4">
      <h2 className="font-semibold">Cars you liked</h2>
      <dl className="mt-2 grid gap-1">
        {styles.map(({ body, liked }, index) => (
          <div
            key={body}
            className="flex items-center gap-3 text-xl font-extrabold min-[360px]:text-2xl"
          >
            <dt className="flex items-center gap-3">
              <span className="arrive" style={{ animationDelay: `${index * 120}ms` }}>
                <Silhouette body={body} className="mb-1.5 w-12 min-[360px]:w-14" />
              </span>
              {BODY_LABELS[body]}
            </dt>
            <dd className="ml-auto">{liked.length}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function ResultCar({ car, reason }: { car: Car; reason?: string }) {
  return (
    <li className="text-sm leading-snug">
      <img
        className="mb-2 aspect-[25/12] w-full rounded-md object-cover"
        src={car.photoUrl}
        alt={car.photoAlt}
        width={car.photo.width}
        height={car.photo.height}
      />
      <h4 className="text-base leading-tight font-bold">
        {car.make} {car.model}
      </h4>
      <p>
        {priceLabel(car.price)}
        {car.lastYear !== null && ' when new'}
      </p>
      {reason && <p className="text-gravel">{reason}</p>}
    </li>
  );
}

const grid = 'mt-4 grid grid-cols-2 gap-x-4 gap-y-6';

function StyleSection({ body, suggestions, liked }: StyleResult<Car>) {
  return (
    <section className="mb-10">
      <h2 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight">
        <Silhouette body={body} className="mb-1.5 w-14" />
        {BODY_LABELS[body]}
      </h2>
      {suggestions.length > 0 && (
        <>
          <h3 className="mt-3 font-semibold">You might also like</h3>
          <ul className={grid}>
            {suggestions.map(({ car, traits, like }) => (
              <ResultCar key={car.id} car={car} reason={reasonLabel(traits, like)} />
            ))}
          </ul>
        </>
      )}
      <h3 className="mt-6 font-semibold">
        {suggestions.length > 0 ? 'Already liked' : 'You’ve seen all of these'}
      </h3>
      <ul className={grid}>
        {liked.map(car => (
          <ResultCar key={car.id} car={car} />
        ))}
      </ul>
    </section>
  );
}

/**
 * What the swipes say so far: the body styles someone likes, with cars to look at next. Without a
 * clear pattern it says so, because a guess would look as sure as a real answer.
 */
export function Results({
  cars,
  answers,
  canContinue,
  onContinue,
  onUndo,
  onStartOver,
}: {
  cars: Car[];
  answers: Answer<Car>[];
  /** Whether there are cars left to swipe. */
  canContinue: boolean;
  onContinue: () => void;
  onUndo: () => void;
  onStartOver: () => void;
}) {
  const [sure, setSure] = useState(false);
  const styles = results(cars, answers);
  const liked = answers.filter(answer => answer.liked).map(({ car }) => car);
  return (
    <>
      {styles.length > 0 ? (
        <>
          <h1 className={heading}>Your kind of car</h1>
          <p className="mt-3">You liked {listed(styles.map(share))}.</p>
          <StyleSign styles={styles} />
        </>
      ) : liked.length > 0 ? (
        <>
          <h1 className={heading}>No clear pattern yet</h1>
          <p className="mt-3">
            You liked {liked.length} of {answers.length}, but no body style stands out.
            {canContinue && ' A few more swipes may settle it.'}
          </p>
        </>
      ) : (
        <>
          <h1 className={heading}>Nothing yet</h1>
          <p className="mt-3">
            You passed on every one. Fair enough.
            {canContinue ? ' There are more to see.' : ' Start over if you’d like another look.'}
          </p>
          {/* The sign they kept choosing, on its post by the road. */}
          <div className="mt-12 flex flex-1 flex-col items-center" aria-hidden="true">
            <PassSign className="z-10 size-32" />
            <div className="min-h-24 w-3 flex-1 bg-slate" />
          </div>
        </>
      )}
      <div
        className={`road pb-[max(2rem,env(safe-area-inset-bottom))] ${
          liked.length ? 'flex-1 pt-8' : 'pt-10'
        } ${styles.length ? '[--road-rise:3rem]' : liked.length ? 'mt-8' : ''}`}
      >
        {styles.map(style => (
          <StyleSection key={style.body} {...style} />
        ))}
        {!styles.length && liked.length > 0 && (
          <section className="mb-10">
            <h2 className="text-xl font-extrabold">The cars you liked</h2>
            <ul className={grid}>
              {liked.map(car => (
                <ResultCar key={car.id} car={car} />
              ))}
            </ul>
          </section>
        )}
        {/* One to a row, so none moves when the last asks to be sure. */}
        <div className="grid gap-3">
          {canContinue && (
            <button type="button" onClick={onContinue} className={button}>
              Keep swiping
            </button>
          )}
          <button type="button" onClick={onUndo} className={button}>
            Undo last swipe
          </button>
          <button
            type="button"
            onClick={() => (sure ? onStartOver() : setSure(true))}
            className={button}
          >
            {sure ? 'Erase my swipes and start over' : 'Start over'}
          </button>
        </div>
      </div>
    </>
  );
}
