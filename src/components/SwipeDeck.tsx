import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Car } from '../lib/catalog';
import { preload } from '../lib/preload';
import { DeckCard } from './DeckCard';
import { UndoIcon } from './icons';
import { LikeSign, PassSign } from './signs';

type Move = { car: Car; liked: boolean };

/** How many photos to fetch beyond the two cards on the page. */
function photosAhead(): number {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return connection?.saveData ? 1 : 5;
}

export function SwipeDeck({
  queue,
  canUndo,
  onSwipe,
  onUndo,
  progress,
  finished,
}: {
  /** Cars still to come, the current one first. */
  queue: Car[];
  canUndo: boolean;
  onSwipe: (car: Car, liked: boolean) => void;
  /** Takes back the last swipe and says whether it was a like. */
  onUndo: () => Move | undefined;
  progress: ReactNode;
  /** What to show once the last card has gone. */
  finished: (undo: () => void) => ReactNode;
}) {
  const [leaving, setLeaving] = useState<Move[]>([]);
  const [returned, setReturned] = useState<Move | null>(null);
  // The first photo gets the connection to itself; the others wait until it is in.
  const [photoReady, setPhotoReady] = useState(false);
  const onPhoto = useCallback(() => setPhotoReady(true), []);
  const [message, setMessage] = useState('');
  // The first card shows how swiping works, until it is touched.
  const [touched, setTouched] = useState(canUndo);
  const [car, next] = queue;

  function swipe(liked: boolean) {
    if (!car) return;
    setTouched(true);
    setLeaving(moves => [...moves, { car, liked }]);
    setReturned(null);
    setMessage(
      `${liked ? 'Liked' : 'Passed on'} ${car.make} ${car.model}. ` +
        (next ? `Next: ${next.make} ${next.model}.` : 'That was the last car.')
    );
    onSwipe(car, liked);
  }

  function undo() {
    const undone = onUndo();
    if (!undone) return;
    const back = undone.car;
    setLeaving(moves => moves.filter(move => move.car.id !== back.id));
    setReturned(undone);
    setMessage(`Back to ${back.make} ${back.model}.`);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'ArrowLeft') swipe(false);
      if (event.key === 'ArrowRight') swipe(true);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const upcoming = queue
    .slice(2, 2 + photosAhead())
    .map(({ photoUrl }) => photoUrl)
    .join(' ');
  useEffect(() => {
    if (photoReady && upcoming) preload(upcoming.split(' '));
  }, [photoReady, upcoming]);

  // The finished screen waits for the last card to fly away.
  const done = !car && leaving.length === 0;
  // Whatever had focus is gone once the screen changes, so focus moves to what replaced it. Not on
  // the first render: arriving on a page should not move focus.
  const screen = useRef<HTMLDivElement>(null);
  const wasDone = useRef(done);
  useEffect(() => {
    if (done !== wasDone.current) screen.current?.focus();
    wasDone.current = done;
  }, [done]);

  // Leaving cards come first so that a card keeps its place on the page as it goes from next, to
  // current, to leaving; moving the element would interrupt its animation.
  const pile = [
    ...leaving.map(move => ({ car: move.car, leaving: move.liked, top: false })),
    ...queue.slice(0, 2).map((item, index) => ({ car: item, leaving: null, top: index === 0 })),
  ];

  return (
    <>
      {done ? (
        <div ref={screen} tabIndex={-1} key="finished" className="flex flex-1 flex-col rounded-lg">
          {finished(undo)}
        </div>
      ) : (
        <>
          <div
            ref={screen}
            tabIndex={-1}
            key="pile"
            role="group"
            aria-label="Current car"
            className="pile relative z-10 min-h-0 w-full flex-1 rounded-sign"
            onPointerDown={() => setTouched(true)}
          >
            {pile.map(card => (
              <DeckCard
                key={card.car.id}
                {...card}
                entering={returned?.car.id === card.car.id ? returned.liked : null}
                hint={!touched && photoReady && card.top}
                showPhoto={photoReady || card.top || card.leaving !== null}
                onSwipe={swipe}
                onGone={gone => setLeaving(moves => moves.filter(move => move.car.id !== gone.id))}
                onPhoto={onPhoto}
              />
            ))}
          </div>

          <div className="road pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] [--road-rise:6rem] tall:[--road-rise:9rem] short:pt-2 phone:flex-2 phone:pt-3">
            {progress}
            {/* On a phone these lie see-through over the foot of the sign; see styles.css. */}
            <div className="sign-buttons grid grid-cols-[1fr_auto_1fr] items-end pt-3 font-semibold short:pt-1 phone-roomy:text-[min(1.125rem,5.8vw)]">
              <button
                type="button"
                onClick={() => swipe(false)}
                className="group mr-6 flex flex-col items-center gap-3 justify-self-end rounded-lg px-1 short:gap-2"
              >
                <span className="m-2.5 transition-transform group-active:scale-90 short:m-2 phone:m-1">
                  <PassSign className="size-13 short:size-11 phone:size-5.5 phone:bg-transparent phone-roomy:size-[28px] phone:text-caution" />
                </span>
                Pass
              </button>
              <button
                type="button"
                onClick={undo}
                disabled={!canUndo}
                className="group flex flex-col items-center gap-3 rounded-lg px-1 disabled:cursor-default disabled:opacity-40 short:gap-2"
              >
                <span className="grid size-12 place-items-center rounded-md bg-white text-asphalt transition-transform group-active:scale-90 short:size-11 phone:size-6 phone:bg-transparent phone:text-white phone-roomy:size-[32px]">
                  <UndoIcon className="size-7 phone:size-6 phone-roomy:size-[32px]" />
                </span>
                Undo
              </button>
              <button
                type="button"
                onClick={() => swipe(true)}
                className="group ml-6 flex flex-col items-center gap-2 justify-self-start rounded-lg px-1 short:gap-1"
              >
                <span className="transition-transform group-active:scale-90">
                  <LikeSign className="size-18 short:size-15 phone:size-7 phone:border-2 phone:bg-transparent phone-roomy:size-[36px]" />
                </span>
                Like
              </button>
            </div>
          </div>
        </>
      )}
      <p role="status" className="sr-only">
        {message}
      </p>
    </>
  );
}
