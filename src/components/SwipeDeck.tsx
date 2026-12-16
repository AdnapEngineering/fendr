import { useCallback, useEffect, useState } from 'react';
import type { Car } from '../lib/catalog';
import { DeckCard } from './DeckCard';
import { LikeIcon, PassIcon, UndoIcon } from './icons';

type Move = { car: Car; liked: boolean };

/**
 * Fetches photos two at a time, which with the next card's own photo makes three. Enough that one
 * stuck download doesn't hold up the rest, and few enough that the nearest cards come first.
 */
async function fetchPhotos(urls: string[], signal: AbortSignal) {
  const waiting = [...urls];
  async function lane() {
    for (let url = waiting.shift(); url && !signal.aborted; url = waiting.shift()) {
      const image = new Image();
      image.fetchPriority = 'low';
      image.src = url;
      await image.decode().catch(() => {});
    }
  }
  await Promise.all([lane(), lane()]);
}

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
}: {
  /** Cars still to come, the current one first. */
  queue: Car[];
  canUndo: boolean;
  onSwipe: (car: Car, liked: boolean) => void;
  /** Takes back the last swipe and says whether it was a like. */
  onUndo: () => { car: Car | undefined; liked: boolean } | undefined;
}) {
  const [leaving, setLeaving] = useState<Move[]>([]);
  const [returned, setReturned] = useState<Move | null>(null);
  // The first photo gets the connection to itself; the others wait until it is in.
  const [photoReady, setPhotoReady] = useState(false);
  const onPhoto = useCallback(() => setPhotoReady(true), []);
  const [message, setMessage] = useState('');
  const [car, next] = queue;

  function swipe(liked: boolean) {
    if (!car) return;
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
    if (!undone?.car) return;
    const { car: back, liked } = undone;
    setLeaving(moves => moves.filter(move => move.car.id !== back.id));
    setReturned({ car: back, liked });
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
    if (!photoReady || !upcoming) return;
    const stop = new AbortController();
    void fetchPhotos(upcoming.split(' '), stop.signal);
    return () => stop.abort();
  }, [photoReady, upcoming]);

  // Leaving cards come first so that a card keeps its place on the page as it goes from next, to
  // current, to leaving; moving the element would interrupt its animation.
  const pile = [
    ...leaving.map(move => ({ car: move.car, leaving: move.liked, top: false })),
    ...queue.slice(0, 2).map((item, index) => ({ car: item, leaving: null, top: index === 0 })),
  ];

  return (
    <>
      <div className="relative min-h-0 w-full flex-1">
        {pile.map(card => (
          <DeckCard
            key={card.car.id}
            {...card}
            entering={returned?.car.id === card.car.id ? returned.liked : null}
            showPhoto={photoReady || card.top || card.leaving !== null}
            onSwipe={swipe}
            onGone={gone => setLeaving(moves => moves.filter(move => move.car.id !== gone.id))}
            onPhoto={onPhoto}
          />
        ))}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-end pt-5 text-base font-semibold">
        <button
          type="button"
          onClick={() => swipe(false)}
          className="group mr-7 flex flex-col items-center gap-3 justify-self-end rounded-lg"
        >
          <span className="m-2 grid size-13 rotate-45 place-items-center rounded-lg border-[3px] border-asphalt bg-caution transition-transform group-active:scale-90">
            <PassIcon className="size-8 -rotate-45" />
          </span>
          Pass
        </button>
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          className="group flex flex-col items-center gap-3 rounded-lg disabled:cursor-default disabled:opacity-40"
        >
          <span className="grid size-12 place-items-center rounded-md border-[3px] border-asphalt bg-white transition-transform group-active:scale-90">
            <UndoIcon className="size-7" />
          </span>
          Undo
        </button>
        <button
          type="button"
          onClick={() => swipe(true)}
          className="group ml-7 flex flex-col items-center gap-2 justify-self-start rounded-lg"
        >
          <span className="grid size-18 place-items-center rounded-full bg-guide text-white ring-[3px] ring-white ring-inset transition-transform group-active:scale-90">
            <LikeIcon className="size-9" />
          </span>
          Like
        </button>
      </div>
      <p role="status" className="sr-only">
        {message}
      </p>
    </>
  );
}
