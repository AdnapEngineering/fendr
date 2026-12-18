import { useMemo, useState, useSyncExternalStore, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import type { Car } from '../lib/catalog';
import { decodeSwipes } from '../lib/share';
import type { SwipeState, SwipeStore } from '../lib/swipes';
import { button, heading } from './buttons';
import { ConfirmButton } from './ConfirmButton';
import { ResultsView } from './Results';
import { withCars } from './SwipeScreen';

const page = 'isolate mx-auto flex w-full max-w-[26rem] flex-1 flex-col px-4';
const road = 'road flex-1 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))]';
const link = `${button} flex items-center justify-center`;

/** The next page should not open as far down as this one was scrolled. */
const toTop = () => window.scrollTo(0, 0);

function onHash(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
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
  const swipes = useMemo(() => decodeSwipes(hash, cars), [hash, cars]);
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
    <main className={`${page} ${answers.some(({ liked }) => liked) ? 'lg:max-w-5xl' : ''}`}>
      <ResultsView
        // A price chosen for one link is not a choice for the next.
        key={hash}
        cars={cars}
        answers={answers}
        shared
        next={
          <>
            <Link href="/" onClick={toTop} className={link}>
              {mine ? 'Back to my own' : 'Find my kind of car'}
            </Link>
            <ConfirmButton
              // A yes to one link is not a yes to the next.
              key={hash}
              label="These are mine: continue"
              question={mine ? `Replace my ${mine} ${mine === 1 ? 'swipe' : 'swipes'}` : null}
              onConfirm={() => {
                store.replace(swipes);
                go('/');
                toTop();
              }}
              className={button}
            />
          </>
        }
      />
    </main>
  );
}

/** Where the installed app on an iPhone, which starts empty, takes in a link copied from Safari. */
export function RestoreScreen({ cars, store }: { cars: Car[]; store: SwipeStore }) {
  const [, go] = useLocation();
  const [wrong, setWrong] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const swipes = decodeSwipes(String(new FormData(event.currentTarget).get('link')), cars);
    if (!swipes) return setWrong(true);
    store.replace(swipes);
    go('/');
    toTop();
  }

  return (
    <main className={page}>
      <h1 className={heading}>Bring your likes</h1>
      <p className="mt-3 mb-8">
        In Safari, open your results in Fendr, tap Share results and choose Copy. Then paste the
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
