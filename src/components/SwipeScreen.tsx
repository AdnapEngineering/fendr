import { useState } from 'react';
import type { Car } from '../lib/catalog';
import { deckOrder } from '../lib/deck';
import type { SwipeState, SwipeStore } from '../lib/swipes';
import { LaneLine } from './LaneLine';
import { SwipeDeck } from './SwipeDeck';

const button = 'min-h-12 rounded-lg border-[3px] border-asphalt bg-white px-5 pt-1 font-bold';

function Finished({
  liked,
  onUndo,
  onStartOver,
}: {
  liked: Car[];
  onUndo: () => void;
  onStartOver: () => void;
}) {
  const [sure, setSure] = useState(false);
  return (
    <div className="pt-6 pb-10">
      <h2 className="text-3xl leading-tight font-extrabold tracking-tight">
        You’ve seen every car
      </h2>
      <p className="mt-2">
        {liked.length
          ? `You liked ${liked.length}. Suggestions based on your likes are coming soon.`
          : 'You passed on all of them. Start over to give them another look.'}
      </p>
      <ul className="mt-5 grid gap-3">
        {liked.map(car => (
          <li key={car.id} className="flex items-center gap-4">
            <img
              className="h-16 w-24 rounded-md object-cover"
              src={car.photoUrl}
              alt=""
              width={96}
              height={64}
            />
            <span className="text-lg font-bold">
              {car.make} {car.model}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-7 flex flex-wrap gap-3">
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
      className={`mx-auto flex w-full max-w-[26rem] flex-1 flex-col px-4 ${queue.length ? 'min-h-[34rem]' : ''}`}
    >
      <h1 className="sr-only">Do you like this car?</h1>
      <div className="pb-4">
        <LaneLine swipes={swipes} total={cars.length} />
        {state.problem && (
          <p className="mt-2 text-sm font-semibold">
            {state.problem === 'blocked'
              ? 'Your browser is blocking storage, so your swipes will be lost when you close this page.'
              : 'Fendr has been updated. Reload this page to get your swipes back.'}
          </p>
        )}
      </div>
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
        finished={undo => (
          <Finished
            liked={swipes.filter(swipe => swipe.liked).map(swipe => byId.get(swipe.car)!)}
            onUndo={undo}
            onStartOver={() => store.startOver()}
          />
        )}
      />
    </main>
  );
}
