/** How far, in pixels, a card must be dragged to count as a swipe. */
export const SWIPE_DISTANCE = 100;
/** How fast, in pixels per millisecond, a shorter flick must be going. */
const FLICK_SPEED = 0.5;
const FLICK_DISTANCE = 24;
/** Only the last moments of a drag say how fast the finger left the screen. */
const SPEED_WINDOW = 100;

export type DragPoint = { x: number; time: number };

/** What letting go here means: a like, a pass, or null to put the card back. */
export function dragResult(start: DragPoint, recent: DragPoint[], end: DragPoint): boolean | null {
  const distance = end.x - start.x;
  if (Math.abs(distance) >= SWIPE_DISTANCE) return distance > 0;

  const from = recent.find(point => end.time - point.time <= SPEED_WINDOW);
  if (!from || end.time <= from.time) return null;
  const speed = (end.x - from.x) / (end.time - from.time);
  const flicked =
    Math.abs(speed) >= FLICK_SPEED &&
    Math.abs(distance) >= FLICK_DISTANCE &&
    Math.sign(speed) === Math.sign(distance);
  return flicked ? distance > 0 : null;
}
