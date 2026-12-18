/** Where someone's own swipes are kept. */
const KEY = 'fendr:swipes';

export type Swipe = { car: string; liked: boolean; at: number };
type Saved = {
  version: 1;
  /** Fixes the deck's order, so a reload shows the same next car. */
  seed: number;
  swipes: Swipe[];
  /** How many swipes there were when they last chose to keep swiping. Missing in older data. */
  resumedAt?: number | null;
};

// Checked by hand because this is the only thing the browser has to check, and a schema library
// would add 5 KB to every first visit.
function isSaved(value: unknown): value is Saved {
  const saved = value as Partial<Saved> | null;
  return (
    saved?.version === 1 &&
    typeof saved.seed === 'number' &&
    (saved.resumedAt == null || typeof saved.resumedAt === 'number') &&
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
  /** How many swipes there were when they last left the results to keep swiping, or null. */
  resumedAt: number | null;
  /**
   * Why swipes are not being saved, if they are not. "blocked": the browser refuses, so they last
   * only while the page is open. "outdated": a newer Fendr in another tab has changed the format.
   */
  problem: 'blocked' | 'outdated' | null;
};

const empty = () => ({
  seed: Math.floor(Math.random() * 2 ** 32),
  swipes: [] as Swipe[],
  resumedAt: null,
});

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
 * The swipes on this device, kept in localStorage, by default someone's own. Everything else the app knows about someone's
 * taste is worked out from these.
 */
export function createSwipeStore(getStorage: () => Storage, storageKey = KEY) {
  const listeners = new Set<() => void>();
  let state = read() ?? write(empty());

  /** What is in storage now, or null if there is nothing this version can use. */
  function read(): SwipeState | null {
    let saved: unknown;
    try {
      saved = parse(getStorage().getItem(storageKey));
    } catch {
      return { ...empty(), problem: 'blocked' };
    }
    // An old tab must never replace data saved by a newer version.
    if (isNewer(saved)) return { ...empty(), problem: 'outdated' };
    if (!isSaved(saved)) return null;
    const { seed, swipes, resumedAt = null } = saved;
    return { seed, swipes, resumedAt, problem: null };
  }

  function write(next: Omit<SwipeState, 'problem'>): SwipeState {
    const { seed, swipes, resumedAt } = next;
    try {
      getStorage().setItem(storageKey, JSON.stringify({ version: 1, seed, swipes, resumedAt }));
      return { seed, swipes, resumedAt, problem: null };
    } catch {
      return { seed, swipes, resumedAt, problem: 'blocked' };
    }
  }

  /**
   * Applies a change to what is in storage now, not to what this tab last saw: phones freeze
   * background tabs, so this one may have missed swipes made in another.
   */
  function change(update: (now: SwipeState) => Partial<SwipeState>) {
    const stored = read();
    if (stored?.problem === 'outdated') return set(stored);
    // What could not be saved is only here, so what is in storage is older.
    const unsaved = state.problem === 'blocked';
    const now = stored && !stored.problem && !unsaved ? stored : state;
    set(write({ ...now, ...update(now) }));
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
      change(({ swipes }) =>
        swipes.some(swipe => swipe.car === car)
          ? {}
          : { swipes: [...swipes, { car, liked, at: Date.now() }] }
      );
    },
    /** Takes back the last swipe on a car still in the catalog, and returns it. */
    undo(inCatalog: (car: string) => boolean): Swipe | undefined {
      let undone: Swipe | undefined;
      change(({ swipes }) => {
        undone = swipes.findLast(swipe => inCatalog(swipe.car));
        return { swipes: swipes.filter(swipe => swipe !== undone) };
      });
      return undone;
    },
    /** Forgets every swipe and shuffles the deck. */
    startOver() {
      change(empty);
    },
    /** Puts the swipes from a link in place of the ones here, and goes to their results. */
    replace(swipes: Pick<Swipe, 'car' | 'liked'>[]) {
      const at = Date.now();
      change(() => ({ swipes: swipes.map(swipe => ({ ...swipe, at })), resumedAt: null }));
    },
    /** Leaves the results to swipe more, given how many swipes led to them. */
    keepSwiping(count: number) {
      change(() => ({ resumedAt: count }));
    },
    /** Goes back to the results without waiting for more swipes. */
    showResults() {
      change(() => ({ resumedAt: null }));
    },
    /** Picks up swipes made in another tab. */
    reload(key: string | null) {
      if (key === storageKey || key === null) set(read() ?? write(empty()));
    },
  };
}

export type SwipeStore = ReturnType<typeof createSwipeStore>;
