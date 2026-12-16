import { useMemo, useState, useSyncExternalStore, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import type { Car } from '../lib/catalog';
import { decodeSwipes, type SharedSwipe } from '../lib/share';
import type { SwipeState, SwipeStore } from '../lib/swipes';
import { button, heading } from './buttons';
import { ResultsView } from './Results';
import { withCars } from './SwipeScreen';

const page = 'isolate mx-auto flex w-full max-w-[26rem] flex-1 flex-col px-4';
const road = 'road flex-1 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))]';
const link = `${button} flex items-center justify-center`;

/** These buttons are at the end of a long page, and the next one should not open halfway down. */
const toTop = () => window.scrollTo(0, 0);

function onHash(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

/** The cars in a link that are still in the deck, or null if there is nothing to show. */
function readLink(text: string, cars: Car[]): SharedSwipe[] | null {
  const known = new Set(cars.map(car => car.id));
  const swipes = decodeSwipes(text)?.filter(({ car }) => known.has(car));
  return swipes?.length ? swipes : null;
}

/** Results that came in a link: a friend's, or someone's own on another phone. */
export function SharedScreen({
  cars,
  state,
  store,
}: {
  cars: Car[];
  state: SwipeState;
  store: SwipeStore;
}) {
  const hash = useSyncExternalStore(onHash, () => window.location.hash);
  const [, go] = useLocation();
  const [sure, setSure] = useState(false);
  const swipes = useMemo(() => readLink(hash, cars), [hash, cars]);
  const answers = useMemo(
    () => withCars(swipes ?? [], new Map(cars.map(car => [car.id, car]))),
    [swipes, cars]
  );

  if (!swipes) {
    return (
      <main className={page}>
        <h1 className={heading}>This link doesn’t work</h1>
        <p className="mt-3 mb-8">Part of it may be missing. Ask for it again, or start your own.</p>
        <div className={road}>
          <Link href="/" className={link}>
            Find my kind of car
          </Link>
        </div>
      </main>
    );
  }

  // Taking over a link's swipes erases the ones here, so it asks first if there are any.
  const mine = state.swipes.length;
  return (
    <main className={page}>
      <ResultsView cars={cars} answers={answers} shared>
        <Link href="/" onClick={toTop} className={link}>
          {mine ? 'Back to my own' : 'Find my kind of car'}
        </Link>
        <button
          type="button"
          onClick={() => {
            if (mine && !sure) return setSure(true);
            store.replace(swipes);
            go('/');
            toTop();
          }}
          className={button}
        >
          {sure
            ? `Replace my ${mine} ${mine === 1 ? 'swipe' : 'swipes'}`
            : 'These are mine: continue'}
        </button>
      </ResultsView>
    </main>
  );
}

/** Where the installed app on an iPhone, which starts empty, takes in a link copied from Safari. */
export function RestoreScreen({ cars, store }: { cars: Car[]; store: SwipeStore }) {
  const [, go] = useLocation();
  const [wrong, setWrong] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const swipes = readLink(String(new FormData(event.currentTarget).get('link')), cars);
    if (!swipes) return setWrong(true);
    store.replace(swipes);
    go('/');
    toTop();
  }

  return (
    <main className={page}>
      <h1 className={heading}>Bring your likes</h1>
      <p className="mt-3 mb-8">
        In Safari, open your results in Fendr, tap Share my results and choose Copy. Then paste the
        link here.
      </p>
      <form onSubmit={submit} className={`${road} grid content-start gap-3`}>
        <label className="font-semibold">
          Your link
          <input
            name="link"
            required
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={wrong}
            aria-describedby="link-problem"
            onChange={() => setWrong(false)}
            className="mt-2 min-h-12 w-full rounded-lg bg-white px-3 font-normal text-asphalt"
          />
        </label>
        <p id="link-problem" role="alert" className="empty:hidden">
          {wrong && 'That isn’t a Fendr results link. Copy it again and paste all of it.'}
        </p>
        <button type="submit" className={button}>
          Bring them over
        </button>
      </form>
    </main>
  );
}
