import { useEffect, useMemo, useState } from 'react';
import type { Car } from '../lib/catalog';
import { cardsAhead, nextCards } from '../lib/deck';
import type { Swipe, SwipeState, SwipeStore } from '../lib/swipes';
import { favorites, resultsAt, resultsDue, type Answer } from '../lib/taste';
import { AboutSign, PhoneSign } from './About';
import { LaneLine } from './LaneLine';
import { Results } from './Results';
import { SwipeDeck } from './SwipeDeck';

/** How many photos to fetch beyond the two cards on the page. */
function photosAhead(): number {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return connection?.saveData ? 1 : 5;
}

/** Says why swipes are not being saved, if they are not. */
export function StorageProblem({ problem }: Pick<SwipeState, 'problem'>) {
  if (!problem) return null;
  return (
    <p className="pb-3 text-sm font-semibold">
      {problem === 'blocked'
        ? 'Your browser is blocking storage, so your swipes will be lost when you close this page.'
        : 'Fendr has been updated. Reload this page to get your swipes back.'}
    </p>
  );
}

export function SwipeScreen({
  cars,
  state,
  store,
  onResults,
  alwaysCheck = false,
}: {
  cars: Car[];
  state: SwipeState;
  store: SwipeStore;
  /** Called with whether results with likes are showing, which is when installing is offered. */
  onResults: (showing: boolean) => void;
  /** Deals the cards that check what stood out without asking first, as for a tester. */
  alwaysCheck?: boolean;
}) {
  const byId = useMemo(() => new Map(cars.map(car => [car.id, car])), [cars]);
  // An undone car goes back on top, even if the deck would now deal another.
  const [undone, setUndone] = useState<Car>();

  const { answers, cards, first, due } = useMemo(() => {
    const answers = withCars(state.swipes, byId);
    const first = answers.some(({ car }) => car === undone) ? undefined : undone;
    const cards = nextCards(cars, state.seed, answers, first);
    const due = !cards.length || resultsDue(answers, state.resumedAt, { alwaysCheck });
    return { answers, cards, first, due };
  }, [cars, byId, state, undone, alwaysCheck]);

  const worthKeeping = due && answers.some(({ liked }) => liked);
  useEffect(() => {
    onResults(worthKeeping);
    return () => onResults(false);
  }, [worthKeeping, onResults]);

  function swipe(car: Car, liked: boolean): Car | undefined {
    store.record(car.id, liked);
    const next = cards[1];
    const now = store.get();
    return resultsDue(withCars(now.swipes, byId), now.resumedAt, { alwaysCheck })
      ? undefined
      : next;
  }

  return (
    <main
      className={`relative isolate mx-auto flex w-full max-w-[26rem] flex-1 flex-col px-4 ${worthKeeping ? 'lg:max-w-5xl' : ''} ${due ? '' : 'sm:min-h-[34rem] phone:before:flex-1'}`}
    >
      <StorageProblem problem={state.problem} />
      {!due && (
        // Sits in the gap beside the card's tab.
        <h1 className="-mb-9 flex h-9 w-[calc(100%-11rem)] items-center text-[0.9375rem] leading-none font-extrabold tracking-tight min-[360px]:text-lg min-[360px]:leading-none phone:text-[min(1.125rem,4.4vw)] phone:leading-none">
          Do you like this car?
        </h1>
      )}
      <SwipeDeck
        cards={due ? [] : cards}
        ahead={() => cardsAhead(cars, state.seed, answers, photosAhead(), first)}
        canUndo={answers.length > 0}
        onSwipe={swipe}
        onUndo={() => {
          const last = store.undo(id => byId.has(id));
          if (!last) return undefined;
          const car = byId.get(last.car)!;
          setUndone(car);
          return { car, liked: last.liked };
        }}
        progress={
          <LaneLine
            answers={answers}
            total={cars.length}
            body={cards[0]?.body}
            goal={resultsAt(answers, state.resumedAt, { alwaysCheck })}
            onResults={favorites(answers).length > 0 ? () => store.showResults() : undefined}
          />
        }
        finished={() => (
          <Results
            cars={cars}
            answers={answers}
            canContinue={cards.length > 0}
            canReload={!state.problem}
            onContinue={() => store.keepSwiping(answers.length)}
            onStartOver={() => {
              setUndone(undefined);
              store.startOver();
            }}
          />
        )}
      />
      {!due && (
        // Beside the card on a screen wide enough to have room, and after the deck when read aloud.
        <>
          <div className="absolute top-0 right-full mr-8 hidden w-60 lg:block xl:mr-12 xl:w-88">
            <AboutSign besideDeck />
          </div>
          <div className="absolute top-0 left-full ml-8 hidden w-60 lg:block xl:ml-12">
            <PhoneSign />
          </div>
        </>
      )}
    </main>
  );
}

/** A saved swipe can be for a car that has since left the catalog. */
export const withCars = (
  swipes: Pick<Swipe, 'car' | 'liked'>[],
  byId: Map<string, Car>
): Answer<Car>[] =>
  swipes.flatMap(({ car: id, liked }) => {
    const car = byId.get(id);
    return car ? [{ car, liked }] : [];
  });
