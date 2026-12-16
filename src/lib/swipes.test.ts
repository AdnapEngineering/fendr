import { describe, expect, it, vi } from 'vitest';
import { createSwipeStore } from './swipes';

function memoryStorage(initial?: string): Storage {
  const data = new Map<string, string>(initial === undefined ? [] : [['fendr:swipes', initial]]);
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as Storage;
}
const answers = (store: ReturnType<typeof createSwipeStore>) =>
  store.get().swipes.map(({ car, liked }) => [car, liked]);

describe('swipe store', () => {
  it('keeps swipes and the deck order across a reload', () => {
    const storage = memoryStorage();
    const before = createSwipeStore(() => storage);
    before.record('ford-bronco', true);
    before.record('kia-carnival', false);

    const after = createSwipeStore(() => storage);
    expect(answers(after)).toEqual([
      ['ford-bronco', true],
      ['kia-carnival', false],
    ]);
    expect(after.get().seed).toBe(before.get().seed);
  });

  it('undoes the last swipe only', () => {
    const store = createSwipeStore(() => memoryStorage());
    store.record('ford-bronco', true);
    store.record('kia-carnival', false);
    expect(store.undo()).toMatchObject({ car: 'kia-carnival', liked: false });
    expect(answers(store)).toEqual([['ford-bronco', true]]);
  });

  it('has nothing to undo at first', () => {
    expect(createSwipeStore(() => memoryStorage()).undo()).toBeUndefined();
  });

  it('counts a car once', () => {
    const store = createSwipeStore(() => memoryStorage());
    store.record('ford-bronco', true);
    store.record('ford-bronco', false);
    expect(answers(store)).toEqual([['ford-bronco', true]]);
  });

  it('starts over with a new order', () => {
    const store = createSwipeStore(() => memoryStorage());
    const { seed } = store.get();
    store.record('ford-bronco', true);
    store.startOver();
    expect(store.get().swipes).toEqual([]);
    expect(store.get().seed).not.toBe(seed);
  });

  it.each([
    'not json',
    'null',
    '7',
    '{"version":1,"seed":1,"swipes":[null]}',
    '{"version":2}',
    '{"version":1,"seed":1,"swipes":[{"car":5}]}',
  ])('starts fresh when the saved data is unreadable: %s', text => {
    const store = createSwipeStore(() => memoryStorage(text));
    expect(store.get()).toMatchObject({ swipes: [], saved: true });
  });

  it('still works when storage is blocked', () => {
    const store = createSwipeStore(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    store.record('ford-bronco', true);
    expect(answers(store)).toEqual([['ford-bronco', true]]);
    expect(store.get().saved).toBe(false);
  });

  it('tells listeners about changes, including ones from another tab', () => {
    const storage = memoryStorage();
    const store = createSwipeStore(() => storage);
    const listener = vi.fn();
    const stop = store.subscribe(listener);

    createSwipeStore(() => storage).record('ford-bronco', true);
    store.reload('fendr:swipes');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(answers(store)).toEqual([['ford-bronco', true]]);

    store.reload('something-else');
    stop();
    store.undo();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
