import {
  AnimatePresence,
  domMax,
  LazyMotion,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import * as m from 'motion/react-m';
import { useEffect, useState } from 'react';
import type { Car } from '../lib/catalog';
import { CarCard } from './CarCard';
import { LikeIcon, PassIcon, UndoIcon } from './icons';

/** How far, in pixels, or how fast, in pixels a second, a drag must go to count as a swipe. */
const DISTANCE = 100;
const SPEED = 500;

/** The last thing that happened, which decides how cards enter and leave. */
type Move = { type: 'swipe' | 'undo'; liked: boolean } | null;

const offscreen = (liked: boolean) => (liked ? 1 : -1) * Math.max(window.innerWidth, 500);

function DeckCard({
  car,
  top,
  move,
  onSwipe,
}: {
  car: Car;
  top: boolean;
  move: Move;
  onSwipe: (liked: boolean) => void;
}) {
  const x = useMotionValue(0);
  const still = useReducedMotion();
  const rotate = useTransform(x, [-300, 300], still ? [0, 0] : [-12, 12]);
  const present = useIsPresent();

  return (
    <m.div
      data-testid={top && present ? 'top-card' : undefined}
      className="absolute inset-0 cursor-grab select-none active:cursor-grabbing"
      style={{
        x,
        rotate,
        zIndex: present ? (top ? 2 : 1) : 3,
        pointerEvents: present ? 'auto' : 'none',
      }}
      // The card underneath and the one flying away are not there for screen readers or the keyboard.
      inert={!top || !present}
      drag={top ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={1}
      onDragEnd={(_, { offset, velocity }) => {
        const flicked =
          Math.abs(velocity.x) > SPEED && Math.sign(velocity.x) === Math.sign(offset.x);
        if (Math.abs(offset.x) > DISTANCE || flicked) onSwipe(offset.x > 0);
      }}
      custom={move}
      variants={{
        // Only a car brought back by undo arrives from the side; the rest are already in the pile.
        enter: (last: Move) =>
          top && last?.type === 'undo' && !still ? { x: offscreen(last.liked) } : { x: 0 },
        center: { x: 0, opacity: 1 },
        leave: (last: Move) =>
          last?.type === 'swipe' && !still
            ? { x: offscreen(last.liked), transition: { duration: 0.28, ease: 'easeOut' } }
            : { opacity: 0, transition: { duration: last?.type === 'swipe' ? 0.12 : 0 } },
      }}
      initial="enter"
      animate="center"
      exit="leave"
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
    >
      <CarCard car={car} x={x} />
    </m.div>
  );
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
  const [move, setMove] = useState<Move>(null);
  const [message, setMessage] = useState('');
  const [car, next] = queue;

  function swipe(liked: boolean) {
    if (!car) return;
    setMove({ type: 'swipe', liked });
    setMessage(
      `${liked ? 'Liked' : 'Passed on'} ${car.make} ${car.model}. ` +
        (next ? `Next: ${next.make} ${next.model}.` : 'That was the last car.')
    );
    onSwipe(car, liked);
  }

  function undo() {
    const undone = onUndo();
    if (!undone) return;
    setMove({ type: 'undo', liked: undone.liked });
    if (undone.car) setMessage(`Back to ${undone.car.make} ${undone.car.model}.`);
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

  // The next two cards are on the page already; fetch a few more so a fast swiper never waits.
  const upcoming = queue
    .slice(2, 7)
    .map(({ photoUrl }) => photoUrl)
    .join(' ');
  useEffect(() => {
    for (const url of upcoming.split(' ').filter(Boolean)) new Image().src = url;
  }, [upcoming]);

  return (
    <LazyMotion features={domMax} strict>
      <div className="relative min-h-0 w-full flex-1">
        <AnimatePresence custom={move} initial={false}>
          {queue.slice(0, 2).map((item, index) => (
            <DeckCard key={item.id} car={item} top={index === 0} move={move} onSwipe={swipe} />
          ))}
        </AnimatePresence>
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
    </LazyMotion>
  );
}
