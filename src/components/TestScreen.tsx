import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link } from 'wouter';
import type { Car } from '../lib/catalog';
import { outcome, outcomeText, parseRound, testRound, type TestRound } from '../lib/people-test';
import { encodeSwipes, shareLink } from '../lib/share';
import { createSwipeStore } from '../lib/swipes';
import { resultsDue } from '../lib/taste';
import { button, heading } from './buttons';
import { ConfirmButton } from './ConfirmButton';
import { SendButton } from './ShareButton';
import { SwipeDeck } from './SwipeDeck';
import { StorageProblem, SwipeScreen, withCars } from './SwipeScreen';

const page = 'isolate mx-auto flex w-full max-w-[26rem] flex-1 flex-col px-4';
const road = 'road mt-8 flex-1 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))]';

// Apart from someone's own swipes, so that testing starts fresh and never changes them.
const swipeStore = createSwipeStore(() => window.localStorage, 'fendr:test-swipes');
const ratingStore = createSwipeStore(() => window.localStorage, 'fendr:test-ratings');
// For as long as the app is open, even on its other pages: coming back here with old swipes would
// bring back a test that another tab has since erased. Both at once, so that they always match.
window.addEventListener('storage', () => {
  swipeStore.reload(null);
  ratingStore.reload(null);
});
const ROUND_KEY = 'fendr:test-round';
const ignore = () => {};

function readRound(): TestRound | undefined {
  try {
    return parseRound(localStorage.getItem(ROUND_KEY));
  } catch {
    return undefined;
  }
}

/** Saves the round, or forgets it. Where storage is blocked, it lasts while the page is open. */
function writeRound(round: TestRound | undefined) {
  try {
    if (round) localStorage.setItem(ROUND_KEY, JSON.stringify(round));
    else localStorage.removeItem(ROUND_KEY);
  } catch {
    // The page says so; see StorageProblem.
  }
}

function Page({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <main className={page}>
      <h1 className={heading}>{title}</h1>
      <p className="mt-3">{text}</p>
      <div className={road}>
        <div className="grid gap-3">{children}</div>
      </div>
    </main>
  );
}

/**
 * The test with people, for whoever is sent its address. They swipe as usual, then rate what Fendr
 * would suggest mixed with random cars. The results come last, because someone who had seen them
 * would know which cars were the suggestions. Nothing leaves the phone unless they send it.
 */
export function TestScreen({ cars }: { cars: Car[] }) {
  const state = useSyncExternalStore(swipeStore.subscribe, swipeStore.get);
  const rated = useSyncExternalStore(ratingStore.subscribe, ratingStore.get);
  const [started, setStarted] = useState(false);
  const byId = useMemo(() => new Map(cars.map(car => [car.id, car])), [cars]);
  const answers = useMemo(() => withCars(state.swipes, byId), [state.swipes, byId]);
  // Kept from when it starts, or a new version midway would deal other cars.
  const [saved, setSaved] = useState(readRound);
  const fresh = useMemo(
    () =>
      !saved && resultsDue(answers, state.resumedAt, { alwaysCheck: true })
        ? testRound(cars, answers, rated.seed)
        : undefined,
    [saved, cars, answers, state.resumedAt, rated.seed]
  );
  useEffect(() => {
    if (!fresh) return;
    writeRound(fresh);
    setSaved(fresh);
  }, [fresh]);
  useEffect(() => {
    const onStorage = () => setSaved(readRound());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const round = saved ?? fresh;
  const ratings = new Set(rated.swipes.map(({ car }) => car));
  const list = round?.cars.flatMap(id => byId.get(id) ?? []) ?? [];
  const left = list.filter(({ id }) => !ratings.has(id));
  const done = list.length - left.length;
  const phase = !round ? 'swipe' : !left.length ? 'end' : done || started ? 'rate' : 'intro';

  // Whatever had focus went with the last screen. Not on arrival, which should not move focus.
  const last = useRef(phase);
  useEffect(() => {
    if (phase === last.current) return;
    last.current = phase;
    const main = document.querySelector('main');
    main?.setAttribute('tabindex', '-1');
    main?.focus({ preventScroll: true });
  }, [phase]);

  if (!round) {
    return (
      <SwipeScreen cars={cars} state={state} store={swipeStore} onResults={ignore} alwaysCheck />
    );
  }

  if (phase === 'intro') {
    return (
      <Page
        title="Thanks. One more round."
        text={`Here are ${left.length} more cars. Like or pass, the same as before, and then you’ll see your results.`}
      >
        <button type="button" className={button} onClick={() => setStarted(true)}>
          Show me the cars
        </button>
      </Page>
    );
  }

  if (phase === 'rate') {
    return (
      <main className={`${page} relative sm:min-h-[34rem] phone:before:flex-1`}>
        <StorageProblem problem={rated.problem} />
        <h1 className="-mb-9 flex h-9 w-[calc(100%-11rem)] items-center text-[0.9375rem] leading-none font-extrabold tracking-tight">
          Do you like this car?
        </h1>
        <SwipeDeck
          cards={left.slice(0, 2)}
          ahead={() => left.slice(2, 5)}
          canUndo={done > 0}
          onSwipe={(car, liked) => {
            ratingStore.record(car.id, liked);
            return left[1];
          }}
          onUndo={() => {
            // After a reload, so that undoing the first one does not go back to the page before.
            setStarted(true);
            const last = ratingStore.undo(id => list.some(car => car.id === id));
            return last && { car: byId.get(last.car)!, liked: last.liked };
          }}
          progress={
            <p className="text-[0.9375rem] leading-snug">
              Car {done + 1} of {list.length}, then your results
            </p>
          }
          finished={() => null}
        />
      </main>
    );
  }

  const result = outcome(round, rated.swipes);
  const text = `${outcomeText(result)} ${shareLink(answers)}`;
  const { suggestions, random } = result;
  return (
    <Page
      title="That’s everything"
      text={
        suggestions.of
          ? `Some of those were our suggestions, and some were random. You liked ${suggestions.liked} of ${suggestions.of} suggestions and ${random.liked} of ${random.of} random cars.`
          : 'You passed on every one. Fair enough, and good to know.'
      }
    >
      <p>
        Send your answers to whoever asked you to test.
        {answers.some(({ liked }) => liked) && ' They include the cars you liked.'}
      </p>
      <SendButton label="Send my answers" what="answers" value={text} data={{ text }} />
      <Link
        href={`/s#${encodeSwipes(answers)}`}
        onClick={() => window.scrollTo(0, 0)}
        className={`${button} flex items-center justify-center`}
      >
        See my results
      </Link>
      <ConfirmButton
        label="Test again"
        question="Erase this test and start again"
        onConfirm={() => {
          // Swipes first: while there are any, a missing round would be made again.
          swipeStore.startOver();
          ratingStore.startOver();
          writeRound(undefined);
          setSaved(undefined);
          setStarted(false);
        }}
        className={button}
      />
    </Page>
  );
}
