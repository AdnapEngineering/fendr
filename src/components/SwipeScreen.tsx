import { useState } from 'react';
import type { BodyStyle, Car } from '../lib/catalog';
import { deckOrder } from '../lib/deck';
import { BODY_LABELS } from '../lib/labels';
import type { SwipeState, SwipeStore } from '../lib/swipes';
import { LaneLine } from './LaneLine';
import { PassSign } from './signs';
import { Silhouette } from './Silhouette';
import { SwipeDeck } from './SwipeDeck';

const button = 'min-h-12 rounded-lg bg-white px-5 pt-1 font-bold text-asphalt';

/** The body styles liked most, and how many of each. */
function topStyles(liked: Car[]): [BodyStyle, number][] {
  const counts = new Map<BodyStyle, number>();
  for (const { body } of liked) counts.set(body, (counts.get(body) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);
}

function Finished({
  liked,
  total,
  onUndo,
  onStartOver,
}: {
  liked: Car[];
  total: number;
  onUndo: () => void;
  onStartOver: () => void;
}) {
  const [sure, setSure] = useState(false);
  return (
    <>
      <h1 className="pt-3 text-4xl leading-none font-extrabold tracking-tight text-balance">
        You’ve seen every car
      </h1>
      {liked.length ? (
        <>
          <p className="mt-3">
            You liked {liked.length} of {total}. Suggestions based on your likes are coming soon.
          </p>
          {/* A distance sign: places on the left, numbers on the right. */}
          <div className="guide-sign z-10 mt-5 overflow-hidden rounded-sign px-6 pt-5 pb-4">
            <h2 className="font-semibold">What you liked most</h2>
            <dl className="mt-2 grid gap-1">
              {topStyles(liked).map(([body, count], index) => (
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
                  <dd className="ml-auto">{count}</dd>
                </div>
              ))}
            </dl>
          </div>
        </>
      ) : (
        <>
          <p className="mt-3">
            You passed on every one. Fair enough. Start over if you’d like another look.
          </p>
          {/* The sign they kept choosing, on its post by the road. */}
          <div className="mt-12 flex flex-1 flex-col items-center" aria-hidden="true">
            <PassSign className="z-10 size-32" />
            <div className="min-h-24 w-3 flex-1 bg-slate" />
          </div>
        </>
      )}
      <div
        className={`road pb-[max(2rem,env(safe-area-inset-bottom))] ${liked.length ? 'flex-1 pt-8 [--road-rise:3rem]' : 'pt-10'}`}
      >
        {liked.length > 0 && (
          <>
            <h2 className="text-xl font-extrabold">The cars you liked</h2>
            <ul className="mt-3 mb-8 grid grid-cols-2 items-end gap-x-4 gap-y-5">
              {liked.map(car => (
                <li key={car.id} className="leading-tight font-bold">
                  <img
                    className="mb-2 h-auto w-full rounded-md"
                    src={car.photoUrl}
                    alt=""
                    width={car.photo.width}
                    height={car.photo.height}
                  />
                  {car.make} {car.model}
                </li>
              ))}
            </ul>
          </>
        )}
        {/* One to a row, so neither moves when the second asks to be sure. */}
        <div className="grid gap-3">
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

export function SwipeScreen({
  cars,
  state,
  store,
}: {
  cars: Car[];
  state: SwipeState;
  store: SwipeStore;
}) {
  const byId = new Map(cars.map(car => [car.id, car]));
  // A saved swipe can be for a car that has since left the catalog.
  const swipes = state.swipes.filter(swipe => byId.has(swipe.car));
  const seen = new Set(swipes.map(swipe => swipe.car));
  // An undone car goes back on top, even if the deck's order has changed since it was swiped.
  const [undone, setUndone] = useState<string | null>(null);
  const queue = deckOrder(cars, state.seed)
    .filter(car => !seen.has(car.id))
    .sort((a, b) => Number(b.id === undone) - Number(a.id === undone));

  return (
    <main
      className={`isolate mx-auto flex w-full max-w-[26rem] flex-1 flex-col px-4 ${queue.length ? 'sm:min-h-[34rem] phone:before:flex-1' : ''}`}
    >
      {state.problem && (
        <p className="pb-3 text-sm font-semibold">
          {state.problem === 'blocked'
            ? 'Your browser is blocking storage, so your swipes will be lost when you close this page.'
            : 'Fendr has been updated. Reload this page to get your swipes back.'}
        </p>
      )}
      {queue.length > 0 && (
        // Sits in the gap beside the card's tab.
        <h1 className="-mb-9 flex h-9 w-[calc(100%-11rem)] items-center text-[0.9375rem] leading-none font-extrabold tracking-tight min-[360px]:text-lg min-[360px]:leading-none phone:text-[min(1.125rem,4.4vw)] phone:leading-none">
          Do you like this car?
        </h1>
      )}
      <SwipeDeck
        queue={queue}
        canUndo={swipes.length > 0}
        onSwipe={(car, liked) => store.record(car.id, liked)}
        onUndo={() => {
          const last = store.undo(id => byId.has(id));
          if (!last) return undefined;
          setUndone(last.car);
          return { car: byId.get(last.car)!, liked: last.liked };
        }}
        progress={<LaneLine swipes={swipes} total={cars.length} body={queue[0]?.body} />}
        finished={undo => (
          <Finished
            liked={swipes.filter(swipe => swipe.liked).map(swipe => byId.get(swipe.car)!)}
            total={cars.length}
            onUndo={undo}
            onStartOver={() => store.startOver()}
          />
        )}
      />
    </main>
  );
}
