import { describe, expect, it } from 'vitest';
import { cars } from '../../data/cars';
import { deckOrder } from './deck';

const seeds = Array.from({ length: 50 }, (_, i) => i * 7919);
const deck = cars as Parameters<typeof deckOrder>[0];
const styles = new Set(deck.map(car => car.body)).size;

describe('deckOrder', () => {
  it('shows every car exactly once', () => {
    for (const seed of seeds) {
      const ids = deckOrder(deck, seed).map(car => car.id);
      expect(ids).toHaveLength(deck.length);
      expect(new Set(ids).size).toBe(deck.length);
    }
  });

  it('shows every body style before repeating one', () => {
    for (const seed of seeds) {
      const first = deckOrder(deck, seed).slice(0, styles);
      expect(new Set(first.map(car => car.body)).size).toBe(styles);
    }
  });

  it('rarely shows one make twice in a row', () => {
    const repeats = seeds.map(
      seed =>
        deckOrder(deck, seed).filter((car, i, order) => car.make === order[i - 1]?.make).length
    );
    expect(Math.max(...repeats)).toBeLessThanOrEqual(2);
  });

  it('gives the same order for the same seed, and others for other seeds', () => {
    const ids = (seed: number) => deckOrder(deck, seed).map(car => car.id);
    expect(ids(1)).toEqual(ids(1));
    expect(ids(1)).not.toEqual(ids(2));
  });

  it('copes with an empty catalog', () => {
    expect(deckOrder([], 1)).toEqual([]);
  });
});
