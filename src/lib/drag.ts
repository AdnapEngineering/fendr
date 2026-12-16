/**
 * How far, in pixels, a card must be dragged to count as a swipe at any speed. Slow swipes on a phone
 * are short, often under a quarter of the screen.
 */
export const SWIPE_DISTANCE = 64;
/** How fast, in pixels per millisecond, a shorter flick must be going. A relaxed flick is about 0.4. */
const FLICK_SPEED = 0.3;
const FLICK_DISTANCE = 24;
/** Only the last moments of a drag say how fast the finger was going, in milliseconds. */
const SPEED_WINDOW = 100;
/** A finger that stopped for this long, in milliseconds, before lifting did not flick. */
const PAUSE = 80;

export type DragPoint = { x: number; time: number };

/** What letting go here means: a like, a pass, or null to put the card back. */
export function dragResult(start: DragPoint, recent: DragPoint[], end: DragPoint): boolean | null {
  const distance = end.x - start.x;
  if (Math.abs(distance) >= SWIPE_DISTANCE) return distance > 0;

  // Lifting a finger arrives a frame or two after its last movement, longer on a busy phone, so
  // speed is measured up to that movement rather than to the lift.
  const last = recent.at(-1)?.x === end.x ? recent.at(-1)! : end;
  const from = recent.find(point => last.time - point.time <= SPEED_WINDOW);
  if (!from || last.time <= from.time || end.time - last.time >= PAUSE) return null;
  const speed = (last.x - from.x) / (last.time - from.time);
  const flicked =
    Math.abs(speed) >= FLICK_SPEED &&
    Math.abs(distance) >= FLICK_DISTANCE &&
    Math.sign(speed) === Math.sign(distance);
  return flicked ? distance > 0 : null;
}
