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
  ['a tap that slips a little is neither', drag(210, 10), null],
  ['a fast start that stops is neither', drag(260, 600, [{ x: 260, time: 550 }]), null],
  ['a flick back toward the middle is neither', drag(240, 600, [{ x: 290, time: 540 }]), null],
  ['no time passing is neither', drag(250, 0), null],
])('%s', (_, result, expected) => {
  expect(result).toBe(expected);
});
