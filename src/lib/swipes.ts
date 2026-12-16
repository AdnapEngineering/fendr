const KEY = 'fendr:swipes';

export type Swipe = { car: string; liked: boolean; at: number };
type Saved = {
  version: 1;
  /** Fixes the deck's order, so a reload shows the same next car. */
  seed: number;
  swipes: Swipe[];
};

// Checked by hand because this is the only thing the browser has to check, and a schema library
// would add 5 KB to every first visit.
function isSaved(value: unknown): value is Saved {
  const saved = value as Partial<Saved> | null;
  return (
    saved?.version === 1 &&
    typeof saved.seed === 'number' &&
    Array.isArray(saved.swipes) &&
    saved.swipes.every(
      (swipe: Partial<Swipe> | null) =>
        typeof swipe?.car === 'string' &&
        typeof swipe.liked === 'boolean' &&
        typeof swipe.at === 'number'
    )
  );
}

export type SwipeState = {
  seed: number;
  swipes: Swipe[];
  /** False when the browser refuses to store anything, so swipes last only while the page is open. */
  saved: boolean;
};

const newSeed = () => Math.floor(Math.random() * 2 ** 32);

/**
 * The swipes on this device, kept in localStorage. Everything else the app knows about someone's
 * taste is worked out from these.
 */
export function createSwipeStore(getStorage: () => Storage) {
  const listeners = new Set<() => void>();
  let state = read();

  function read(): SwipeState {
    try {
      const text = getStorage().getItem(KEY);
      const saved: unknown = text ? JSON.parse(text) : null;
      if (isSaved(saved)) return { seed: saved.seed, swipes: saved.swipes, saved: true };
    } catch (error) {
      // Unreadable JSON is treated like no swipes at all; anything else means storage is blocked.
      if (!(error instanceof SyntaxError)) return { seed: newSeed(), swipes: [], saved: false };
    }
    return write({ seed: newSeed(), swipes: [] });
  }

  function write({ seed, swipes }: Omit<SwipeState, 'saved'>): SwipeState {
    try {
      getStorage().setItem(KEY, JSON.stringify({ version: 1, seed, swipes }));
      return { seed, swipes, saved: true };
    } catch {
      return { seed, swipes, saved: false };
    }
  }

  function set(next: SwipeState) {
    state = next;
    for (const listener of listeners) listener();
  }

  return {
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** Saves a swipe. A second swipe on the same car is ignored: undo it first. */
    record(car: string, liked: boolean) {
      if (state.swipes.some(swipe => swipe.car === car)) return;
      set(write({ ...state, swipes: [...state.swipes, { car, liked, at: Date.now() }] }));
    },
    /** Takes back the last swipe and returns it. */
    undo(): Swipe | undefined {
      const last = state.swipes.at(-1);
      if (last) set(write({ ...state, swipes: state.swipes.slice(0, -1) }));
      return last;
    },
    /** Forgets every swipe and shuffles the deck. */
    startOver() {
      set(write({ seed: newSeed(), swipes: [] }));
    },
    /** Picks up swipes made in another tab. */
    reload(key: string | null) {
      if (key === KEY || key === null) set(read());
    },
  };
}

export type SwipeStore = ReturnType<typeof createSwipeStore>;
