import { describe, expect, it, vi } from 'vitest';
import { createSwipeStore } from './swipes';

function memoryStorage(initial?: string): Storage {
  const data = new Map<string, string>(initial === undefined ? [] : [['fendr:swipes', initial]]);
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as Storage;
}
const any = () => true;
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
    expect(store.undo(any)).toMatchObject({ car: 'kia-carnival', liked: false });
    expect(answers(store)).toEqual([['ford-bronco', true]]);
  });

  it('has nothing to undo at first', () => {
    expect(createSwipeStore(() => memoryStorage()).undo(any)).toBeUndefined();
  });

  it('counts a car once', () => {
    const store = createSwipeStore(() => memoryStorage());
    store.record('ford-bronco', true);
    store.record('ford-bronco', false);
    expect(answers(store)).toEqual([['ford-bronco', true]]);
  });

  it('takes over the swipes from a link, and shows their results', () => {
    const store = createSwipeStore(() => memoryStorage());
    store.record('ford-bronco', true);
    store.keepSwiping(1);
    store.replace([{ car: 'kia-carnival', liked: false }]);
    expect(answers(store)).toEqual([['kia-carnival', false]]);
    expect(store.get().resumedAt).toBeNull();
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
    '{"version":1,"seed":1,"swipes":[{"car":5}]}',
  ])('starts fresh when the saved data is unreadable: %s', text => {
    const store = createSwipeStore(() => memoryStorage(text));
    expect(store.get()).toMatchObject({ swipes: [], problem: null });
  });

  it('still works when storage is blocked', () => {
    const store = createSwipeStore(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    store.record('ford-bronco', true);
    expect(answers(store)).toEqual([['ford-bronco', true]]);
    expect(store.get().problem).toBe('blocked');
  });

  it('loses nothing while storage is full, and saves it all once there is room', () => {
    const storage = memoryStorage();
    const save = storage.setItem;
    const store = createSwipeStore(() => storage);
    store.record('ford-bronco', true);
    storage.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
    store.record('kia-carnival', false);
    store.record('mazda-3', true);
    expect(answers(store).map(([car]) => car)).toEqual(['ford-bronco', 'kia-carnival', 'mazda-3']);
    storage.setItem = save;
    store.record('kia-soul', true);
    expect(store.get().problem).toBeNull();
    expect(answers(createSwipeStore(() => storage))).toHaveLength(4);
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
    store.undo(any);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('skips cars that have left the catalog when undoing', () => {
    const store = createSwipeStore(() => memoryStorage());
    store.record('ford-bronco', true);
    store.record('gone-car', true);
    expect(store.undo(car => car !== 'gone-car')).toMatchObject({ car: 'ford-bronco' });
    expect(answers(store)).toEqual([['gone-car', true]]);
  });

  it('adds to swipes another tab saved without this one hearing about it', () => {
    const storage = memoryStorage();
    const frozen = createSwipeStore(() => storage);
    createSwipeStore(() => storage).record('ford-bronco', true);
    frozen.record('kia-carnival', false);
    expect(answers(createSwipeStore(() => storage))).toEqual([
      ['ford-bronco', true],
      ['kia-carnival', false],
    ]);
  });

  it('remembers when someone chose to keep swiping, until they start over', () => {
    const storage = memoryStorage('{"version":1,"seed":1,"swipes":[]}');
    const store = createSwipeStore(() => storage);
    expect(store.get().resumedAt).toBeNull();
    store.keepSwiping(13);
    store.record('ford-bronco', true);
    expect(createSwipeStore(() => storage).get().resumedAt).toBe(13);
    store.showResults();
    expect(store.get().resumedAt).toBeNull();
    store.keepSwiping(14);
    store.startOver();
    expect(store.get()).toMatchObject({ swipes: [], resumedAt: null });
  });

  it('never overwrites data from a newer version', () => {
    const newer = '{"version":2,"swipes":[{"anything":true}]}';
    const storage = memoryStorage(newer);
    const store = createSwipeStore(() => storage);
    store.record('ford-bronco', true);
    store.undo(any);
    store.startOver();
    store.reload(null);
    expect(storage.getItem('fendr:swipes')).toBe(newer);
    expect(store.get().problem).toBe('outdated');
  });
});
