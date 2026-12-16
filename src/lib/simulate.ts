import { nextCards } from './deck';
import { randomFrom } from './random';
import type { Answer, TasteCar } from './taste';

/** Plays a deck with a made-up person who likes each car with the given chance. For tests. */
export function simulate<T extends TasteCar>(
  cars: T[],
  seed: number,
  swipes: number,
  chance: (car: T) => number,
  deal: (cars: T[], seed: number, answers: Answer<T>[]) => T | undefined = (...deck) =>
    nextCards(...deck)[0]
): Answer<T>[] {
  const random = randomFrom(seed * 31 + 5);
  const answers: Answer<T>[] = [];
  while (answers.length < swipes) {
    const car = deal(cars, seed, answers);
    if (!car) break;
    answers.push({ car, liked: random() < chance(car) });
  }
  return answers;
}
