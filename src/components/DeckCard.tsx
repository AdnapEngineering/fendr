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
  hint,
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
  hint: boolean;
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
    element.current!.toggleAttribute('data-dragged', x !== 0);
  }

  // A button, a key or undo can move the pile along mid-drag. The finger must then let go of this
  // card, or lifting it would swipe whichever car is on top by then.
  useLayoutEffect(() => {
    if (top) return;
    const current = drag.current;
    drag.current = null;
    if (current?.moved && leaving === null) place(0);
  }, [top, leaving]);

  useLayoutEffect(() => {
    if (leaving === null) return;
    const card = element.current!;
    const duration = stillness() ? 120 : 260;
    const out = card.animate(stillness() ? { opacity: 0 } : { transform: offscreen(leaving) }, {
      duration,
      easing: 'ease-out',
      fill: 'forwards',
    });
    // A timer and not the animation's own finish event, which Safari's engine sometimes drops when
    // many cards fly at once. The results wait for the last card, so they would never show.
    const timer = setTimeout(() => onGone(car), duration);
    // Runs when the card is gone, or when undo wants it back before it has left.
    return () => {
      clearTimeout(timer);
      out.cancel();
      card.style.transform = '';
      card.style.setProperty('--drag', '0');
      card.removeAttribute('data-dragged');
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
    const point = { x: event.clientX, time: event.timeStamp };
    drag.current = {
      pointer: event.pointerId,
      start: { ...point },
      recent: [point],
      moved: false,
    };
  }

  function onPointerMove(event: PointerEvent) {
    const current = drag.current;
    if (!current || event.pointerId !== current.pointer) return;
    // The mouse button came up somewhere this card could not see.
    if (event.buttons === 0) return endDrag(event, true);
    if (!current.moved) {
      if (Math.abs(event.clientX - current.start.x) < SLOP) return;
      const card = element.current!;
      current.moved = true;
      // Keeps the drag going when the finger leaves the card.
      card.setPointerCapture(event.pointerId);
      // Catches a card that is still sliding back, from where it is.
      const x = new DOMMatrix(getComputedStyle(card).transform).m41;
      for (const animation of card.getAnimations()) animation.cancel();
      current.start.x -= x;
    }
    const x = event.clientX - current.start.x;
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
      // Shows the answer on its way out, even when a button or key gave it.
      data-leaving={leaving ?? undefined}
      // Scrolling and zooming stay with the browser; sideways drags are ours.
      className={`absolute inset-0 touch-pan-y touch-pinch-zoom select-none [-webkit-touch-callout:none] ${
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
      <CarCard car={car} showPhoto={showPhoto} urgent={top} hint={hint} onPhoto={onPhoto} />
    </div>
  );
}
