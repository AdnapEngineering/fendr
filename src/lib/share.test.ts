import { describe, expect, it } from 'vitest';
import { carNumbers } from '../../data/car-numbers';
import { cars } from '../../data/cars';
import { decodeSwipes, encodeSwipes, MOST_NUMBERS } from './share';

const deck = cars.map(({ id }) => ({ id, number: carNumbers[id]! }));
const answers = deck.map((car, index) => ({ car, liked: index % 3 === 0 }));
const plain = (list: typeof answers) => list.map(({ car, liked }) => ({ car: car.id, liked }));
const few = answers.slice(5, 19);
const code = encodeSwipes(few);

describe('car numbers', () => {
  it('has one for every car in the deck, with room in two letters', () => {
    for (const { id, number } of deck) expect(number, id).toBeLessThan(MOST_NUMBERS);
  });

  it('never drops or reuses one', () => {
    // A removed line leaves a gap, and a reused number shows up twice.
    const numbers = Object.values(carNumbers).sort((a, b) => a - b);
    expect(numbers).toEqual(numbers.map((_, index) => index + 1));
  });
});

describe('a results link', () => {
  it('brings back the same swipes in the same order', () => {
    expect(decodeSwipes(`https://example.com/s#${code}`, deck)).toEqual(plain(few));
    expect(decodeSwipes(` ${encodeSwipes(answers)}\n`, deck)).toEqual(plain(answers));
  });

  it('is two letters a car and one more, all safe in a web address', () => {
    expect(code).toHaveLength(few.length * 2 + 1);
    expect(encodeSwipes(answers)).toMatch(/^[\w-]+$/);
  });

  it('has room for the highest number', () => {
    const last = { id: 'last', number: MOST_NUMBERS - 1 };
    for (const liked of [true, false]) {
      expect(decodeSwipes(encodeSwipes([{ car: last, liked }]), [last])).toEqual([
        { car: 'last', liked },
      ]);
    }
  });

  it('skips a car that has left the deck', () => {
    const left = deck.filter(car => car !== few[0]!.car);
    expect(decodeSwipes(code, left)).toEqual(plain(few.slice(1)));
  });

  it('notices when its end is missing or a letter has changed', () => {
    for (let length = code.length - 4; length < code.length; length++) {
      expect(decodeSwipes(code.slice(0, length), deck), `${length} letters`).toBeNull();
    }
    for (let i = 0; i < code.length; i++) {
      const wrong = code.slice(0, i) + (code[i] === 'x' ? 'y' : 'x') + code.slice(i + 1);
      expect(decodeSwipes(wrong, deck), `letter ${i}`).toBeNull();
    }
  });

  it.each(['', '#', 'A', 'https://example.com/', 'hello there', '<script>', '~ford-bronco'])(
    'has nothing in %j',
    text => {
      expect(decodeSwipes(text, deck)).toBeNull();
    }
  );
});
