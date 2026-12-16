import { describe, expect, it } from 'vitest';
import { cars } from '../../data/cars';
import { decodeSwipes, encodeSwipes } from './share';

const swipes = [
  { car: 'ford-bronco', liked: true },
  { car: 'kia-carnival', liked: false },
  { car: 'mazda-3', liked: true },
];

describe('a results link', () => {
  it('brings back the same swipes in the same order', () => {
    expect(decodeSwipes(`https://example.com/shared#${encodeSwipes(swipes)}`)).toEqual(swipes);
  });

  it('can carry the whole deck without being changed on the way', () => {
    const all = cars.map(({ id }, index) => ({ car: id, liked: index % 2 === 0 }));
    const code = encodeSwipes(all);
    expect(encodeURI(code)).toBe(code);
    expect(code.length).toBeLessThan(2000);
    expect(decodeSwipes(code)).toEqual(all);
  });

  it('counts a car once and forgives spaces around it', () => {
    expect(decodeSwipes(' ford-bronco.~ford-bronco \n')).toEqual([swipes[0]]);
  });

  it.each(['', '#', 'https://example.com/', 'ford-bronco..mazda-3', '<script>', 'hello there'])(
    'has nothing in %j',
    text => {
      expect(decodeSwipes(text)).toBeNull();
    }
  );
});
