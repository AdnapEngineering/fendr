import type { Car } from './catalog';

type DeckCar = Pick<Car, 'id' | 'make' | 'body'>;

/** A repeatable random number generator (mulberry32): one seed always gives one sequence. */
function randomFrom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/**
 * The order cars are shown in. Deals one car of each body style before repeating any, and avoids
 * the same make twice in a row where it can. The same seed always gives the same order, so a
 * reload or an undo brings back the card that was there.
 */
export function deckOrder<T extends DeckCar>(cars: T[], seed: number): T[] {
  const random = randomFrom(seed);
  const piles = new Map<string, T[]>();
  for (const car of shuffle(cars, random)) {
    piles.set(car.body, [...(piles.get(car.body) ?? []), car]);
  }

  const order: T[] = [];
  while (order.length < cars.length) {
    let round = shuffle(
      [...piles.values()].flatMap(pile => pile.shift() ?? []),
      random
    );
    while (round.length) {
      const lastMake = order.at(-1)?.make;
      // Deals the make with the most cars left in the round first, so they don't pile up at the end.
      const left = (car: T) => round.filter(other => other.make === car.make).length;
      const choices = round.filter(car => car.make !== lastMake);
      const next = (choices.length ? choices : round).reduce((best, car) =>
        left(car) > left(best) ? car : best
      );
      order.push(next);
      round = round.filter(car => car !== next);
    }
  }
  return order;
}
