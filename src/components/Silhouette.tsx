import type { BodyStyle } from '../lib/catalog';

/** Outline with the windows cut out, then where the wheels touch the road and how big they are. */
type Shape = [outline: string, rear: number, front: number, wheel: number];

/** One side view per body style, drawn for Fendr on a 64 by 24 grid, all driving to the right. */
const SHAPES: Record<BodyStyle, Shape> = {
  'compact-suv': [
    'M6 19.5V9.5C6 8 6.5 7 7.5 5.8L9.5 3.6C10.3 2.7 11.5 2.3 13 2.3H33C35 2.3 36.5 2.9 38 4.2L44 9.3 53 10.8C57 11.5 58.5 13 58.5 16V19.5H54a6 6 0 0 0-12 0H22a6 6 0 0 0-12 0zM11.5 5H21V9.5H9.5zM23.5 5H33C34.5 5 35.5 5.5 36.5 6.4L40 9.5H23.5z',
    16,
    48,
    4.6,
  ],
  'large-suv': [
    'M2 19.5V5C2 2.5 3 1 5.5 1H36C38 1 39.5 1.6 41 3L47 8.5 57 9.8C60.5 10.3 62 12 62 15V19.5H56.3a6.3 6.3 0 0 0-12.6 0H19.8a6.3 6.3 0 0 0-12.6 0zM5 3.8H14V8.7H5zM16.5 3.8H25.5V8.7H16.5zM28 3.8H36C37.5 3.8 38.5 4.2 39.5 5.2L43 8.7H28z',
    13.5,
    50,
    5,
  ],
  'off-road-suv': [
    'M8 19.5V13H4V5.5H8V1H39L43.5 8.5H59V17H61V19.5H57a7 7 0 0 0-14 0H24a7 7 0 0 0-14 0zM11 3.8H21.5V8.5H11zM24 3.8H37.2L40 8.5H24z',
    17,
    50,
    5.6,
  ],
  truck: [
    'M2 19.5V9.5H23V3.5C23 2 24 1.3 25.5 1.3H37C39 1.3 40.2 1.8 41.5 3.2L46.5 8.8 57 10C60.5 10.5 62 12 62 15V19.5H56.3a6.3 6.3 0 0 0-12.6 0H19.3a6.3 6.3 0 0 0-12.6 0zM26 4H32V8.9H26zM34.5 4H37.5L42 8.9H34.5z',
    13,
    50,
    5,
  ],
  sedan: [
    'M3 19.5V13.5C3 11.5 4 10.3 6.5 10L13 9.3 20.5 4.8C22 3.9 23.5 3.5 25.5 3.5H33.5C36 3.5 37.5 4.1 39.5 5.5L45.5 9.8 55.5 11.5C59.5 12.2 61 13.5 61 16.5V19.5H55.5a6 6 0 0 0-12 0H20a6 6 0 0 0-12 0zM17.5 9.7L22.5 6.7C23.5 6.2 24.5 6 25.5 6H28.5V9.7zM31 6H33.5C35 6 36 6.4 37.5 7.4L40.7 9.7H31z',
    14,
    49.5,
    4.6,
  ],
  hatchback: [
    'M9 19.5V11C9 9.5 9.5 8.5 10.5 7.2L12.5 4.5C13.5 3.2 15 2.8 17 2.8H31C33.5 2.8 35 3.4 36.5 4.6L43 9.8 51 11.5C54.5 12.3 56 13.7 56 16.5V19.5H52a6 6 0 0 0-12 0H23.5a6 6 0 0 0-12 0zM15 5.5H23V9.7H12.5zM25.5 5.5H31C32.5 5.5 33.7 5.9 34.7 6.7L38.5 9.7H25.5z',
    17.5,
    46,
    4.6,
  ],
  coupe: [
    'M4 19.5V13C4 11.5 4.8 10.8 6.5 10.6L11 10.2C17 6 22 4.5 28 4.5C32 4.5 35 5.5 37.5 7.2L42 10.2 53.5 12C58.5 12.8 60.5 14 60.5 17V19.5H55a6 6 0 0 0-12 0H20a6 6 0 0 0-12 0zM17 10.3C20.5 8 24 7 28 7C31 7 33 7.7 35 9L36.8 10.3z',
    14,
    49,
    4.6,
  ],
  convertible: [
    'M4 19.5V13.5C4 11.5 5 10.8 7 10.6L17 10 18.5 8H21.5L22.5 10.3H34L29.8 5.3 32 4 38.5 10.3 52.5 11.7C58.5 12.4 60.5 14 60.5 17V19.5H55a6 6 0 0 0-12 0H20a6 6 0 0 0-12 0z',
    14,
    49,
    4.6,
  ],
  wagon: [
    'M2.5 19.5V11C2.5 9.8 3 9 3.7 8.2L6.8 4.5C7.8 3.4 9 3 10.5 3H33.5C36 3 37.5 3.6 39.5 5L46 9.8 55.5 11.5C59.5 12.2 61 13.5 61 16.5V19.5H55.5a6 6 0 0 0-12 0H19.5a6 6 0 0 0-12 0zM9.5 5.6H17.5V9.7H6.5zM20 5.6H28V9.7H20zM30.5 5.6H33.5C35 5.6 36 6 37.3 6.9L41.2 9.7H30.5z',
    13.5,
    49.5,
    4.6,
  ],
  minivan: [
    'M3 19.5V6C3 3 4.5 1.5 7.5 1.5H32C36 1.5 38 2.3 40.5 4.2L48.5 10.3 56.5 12C60 12.8 61.5 14 61.5 16.5V19.5H56a6 6 0 0 0-12 0H19.5a6 6 0 0 0-12 0zM6 4.3H15V9.5H6zM17.5 4.3H28V9.5H17.5zM30.5 4.3H32C35 4.3 36.8 4.9 38.5 6.2L43 9.5H30.5z',
    13.5,
    50,
    4.6,
  ],
};

/** What a body style looks like, for people who don't know the word for it. */
export function Silhouette({ body, className }: { body: BodyStyle; className?: string }) {
  const [outline, rear, front, wheel] = SHAPES[body];
  return (
    <svg viewBox="0 0 64 24" className={className} aria-hidden="true" fill="currentColor">
      <path fillRule="evenodd" d={outline} />
      <circle cx={rear} cy={24 - wheel} r={wheel} />
      <circle cx={front} cy={24 - wheel} r={wheel} />
    </svg>
  );
}
