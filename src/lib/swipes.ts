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
  /**
   * Why swipes are not being saved, if they are not. "blocked": the browser refuses, so they last
   * only while the page is open. "outdated": a newer Fendr in another tab has changed the format.
   */
  problem: 'blocked' | 'outdated' | null;
};

const newSeed = () => Math.floor(Math.random() * 2 ** 32);

function parse(text: string | null): unknown {
  try {
    return text && JSON.parse(text);
  } catch {
    return null;
  }
}

const isNewer = (value: unknown) =>
  typeof value === 'object' && value !== null && Number((value as Saved).version) > 1;

/**
 * The swipes on this device, kept in localStorage. Everything else the app knows about someone's
 * taste is worked out from these.
 */
export function createSwipeStore(getStorage: () => Storage) {
  const listeners = new Set<() => void>();
  let state = read() ?? write({ seed: newSeed(), swipes: [] });

  /** What is in storage now, or null if there is nothing this version can use. */
  function read(): SwipeState | null {
    let saved: unknown;
    try {
      saved = parse(getStorage().getItem(KEY));
    } catch {
      return { seed: newSeed(), swipes: [], problem: 'blocked' };
    }
    // An old tab must never replace data saved by a newer version.
    if (isNewer(saved)) return { seed: newSeed(), swipes: [], problem: 'outdated' };
    return isSaved(saved) ? { seed: saved.seed, swipes: saved.swipes, problem: null } : null;
  }

  function write({ seed, swipes }: Omit<SwipeState, 'problem'>): SwipeState {
    try {
      getStorage().setItem(KEY, JSON.stringify({ version: 1, seed, swipes }));
      return { seed, swipes, problem: null };
    } catch {
      return { seed, swipes, problem: 'blocked' };
    }
  }

  /**
   * Applies a change to what is in storage now, not to what this tab last saw: phones freeze
   * background tabs, so this one may have missed swipes made in another.
   */
  function change(update: (swipes: Swipe[]) => Swipe[], seed?: number) {
    const stored = read();
    if (stored?.problem === 'outdated') return set(stored);
    const { seed: lastSeed, swipes } = stored && !stored.problem ? stored : state;
    set(write({ seed: seed ?? lastSeed, swipes: update(swipes) }));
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
      change(swipes =>
        swipes.some(swipe => swipe.car === car)
          ? swipes
          : [...swipes, { car, liked, at: Date.now() }]
      );
    },
    /** Takes back the last swipe on a car still in the catalog, and returns it. */
    undo(inCatalog: (car: string) => boolean): Swipe | undefined {
      let undone: Swipe | undefined;
      change(swipes => {
        undone = swipes.findLast(swipe => inCatalog(swipe.car));
        return swipes.filter(swipe => swipe !== undone);
      });
      return undone;
    },
    /** Forgets every swipe and shuffles the deck. */
    startOver() {
      change(() => [], newSeed());
    },
    /** Picks up swipes made in another tab. */
    reload(key: string | null) {
      if (key === KEY || key === null) set(read() ?? write({ seed: newSeed(), swipes: [] }));
    },
  };
}

export type SwipeStore = ReturnType<typeof createSwipeStore>;
