import { useLayoutEffect, useRef, type PointerEvent } from 'react';
import type { Car } from '../lib/catalog';
import { dragResult, SWIPE_DISTANCE, type DragPoint } from '../lib/drag';
import { CarCard } from './CarCard';

/** Movement below this is a tap or the start of a scroll, so the card stays put. */
const SLOP = 6;

const stillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const tilted = (x: number) => `translate3d(${x}px, 0, 0) rotate(${stillness() ? 0 : x / 25}deg)`;
const offscreen = (liked: boolean) => tilted((liked ? 1 : -1) * (window.innerWidth / 2 + 300));

/**
 * One card in the pile. Dragging writes straight to the element's style, and the rest are Web
 * Animations, so moving a card never re-renders React and stays smooth on slow phones.
 */
export function DeckCard({
  car,
  top,
  leaving,
  entering,
  showPhoto,
  onSwipe,
  onGone,
  onPhoto,
}: {
  car: Car;
  /** The card that can be swiped. */
  top: boolean;
  /** Which way a swiped card is flying out, or null. */
  leaving: boolean | null;
  /** Which way an undone card comes back from, or null. */
  entering: boolean | null;
  showPhoto: boolean;
  onSwipe: (liked: boolean) => void;
  onGone: (car: Car) => void;
  /** The photo has loaded, or failed to. */
  onPhoto: () => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; start: DragPoint; recent: DragPoint[]; moved: boolean }>(
    null
  );

  function place(x: number) {
    const { style } = element.current!;
    style.transform = x ? tilted(x) : '';
    style.setProperty('--drag', String(x / SWIPE_DISTANCE));
  }

  useLayoutEffect(() => {
    if (leaving === null) return;
    const card = element.current!;
    const out = card.animate(stillness() ? { opacity: 0 } : { transform: offscreen(leaving) }, {
      duration: stillness() ? 120 : 260,
      easing: 'ease-out',
      fill: 'forwards',
    });
    out.onfinish = () => onGone(car);
    // Runs when the card is gone, or when undo wants it back before it has left.
    return () => {
      out.cancel();
      card.style.transform = '';
      card.style.setProperty('--drag', '0');
    };
    // Only a change of direction starts the animation; the callbacks are new on every render.
  }, [leaving]);

  useLayoutEffect(() => {
    if (entering === null || stillness()) return;
    const back = element.current!.animate(
      { transform: [offscreen(entering), 'none'] },
      { duration: 280, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' }
    );
    return () => back.cancel();
  }, [entering]);

  function onPointerDown(event: PointerEvent) {
    if (!top || drag.current || !event.isPrimary || event.button !== 0) return;
    const start = { x: event.clientX, time: event.timeStamp };
    drag.current = { pointer: event.pointerId, start, recent: [start], moved: false };
  }

  function onPointerMove(event: PointerEvent) {
    const current = drag.current;
    if (!current || event.pointerId !== current.pointer) return;
    const x = event.clientX - current.start.x;
    if (!current.moved) {
      if (Math.abs(x) < SLOP) return;
      current.moved = true;
      // Keeps the drag going when the finger leaves the card.
      element.current!.setPointerCapture(event.pointerId);
    }
    current.recent.push({ x: event.clientX, time: event.timeStamp });
    if (current.recent.length > 12) current.recent.shift();
    place(x);
  }

  function endDrag(event: PointerEvent, cancelled: boolean) {
    const current = drag.current;
    if (!current || event.pointerId !== current.pointer) return;
    drag.current = null;
    if (!current.moved) return;

    const end = { x: event.clientX, time: event.timeStamp };
    const liked = cancelled ? null : dragResult(current.start, current.recent, end);
    if (liked !== null) return onSwipe(liked);

    const card = element.current!;
    const from = card.style.transform;
    place(0);
    if (!stillness()) {
      card.animate(
        { transform: [from, 'none'] },
        { duration: 240, easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)' }
      );
    }
  }

  const gone = leaving !== null;
  return (
    <div
      ref={element}
      data-testid={top ? 'top-card' : undefined}
      // pan-y leaves vertical scrolling to the browser and sideways drags to us.
      className={`absolute inset-0 touch-pan-y select-none [-webkit-touch-callout:none] ${
        gone
          ? 'pointer-events-none z-30'
          : top
            ? 'z-20 cursor-grab will-change-transform active:cursor-grabbing'
            : 'z-10'
      }`}
      // The card underneath and any flying away are not there for screen readers or the keyboard.
      inert={!top}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={event => endDrag(event, false)}
      onPointerCancel={event => endDrag(event, true)}
    >
      <CarCard car={car} showPhoto={showPhoto} urgent={top} onPhoto={onPhoto} />
    </div>
  );
}
