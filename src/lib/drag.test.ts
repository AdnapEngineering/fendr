import { expect, it } from 'vitest';
import { dragResult } from './drag';

const start = { x: 200, time: 0 };
const drag = (x: number, time: number, recent: { x: number; time: number }[] = []) =>
  dragResult(start, [start, ...recent], { x, time });

it.each([
  ['a long slow drag right is a like', drag(310, 900), true],
  ['a long slow drag left is a pass', drag(90, 900), false],
  ['a short slow drag is neither', drag(250, 900), null],
  ['a quick flick right is a like', drag(250, 60), true],
  ['a quick flick left is a pass', drag(150, 60), false],
  ['a relaxed flick is a like', drag(270, 170, [{ x: 235, time: 88 }]), true],
  [
    'a flick on a busy phone, with few and late events, is a like',
    drag(270, 140, [
      { x: 235, time: 40 },
      { x: 253, time: 74 },
      { x: 270, time: 106 },
    ]),
    true,
  ],
  ['a short unhurried drag is neither', drag(270, 600, [{ x: 250, time: 505 }]), null],
  ['a tap that slips a little is neither', drag(210, 10), null],
  [
    'a fast start that stops is neither',
    drag(260, 600, [
      { x: 230, time: 440 },
      { x: 260, time: 500 },
    ]),
    null,
  ],
  ['a flick back toward the middle is neither', drag(240, 600, [{ x: 290, time: 540 }]), null],
  ['no time passing is neither', drag(250, 0), null],
])('%s', (_, result, expected) => {
  expect(result).toBe(expected);
});
