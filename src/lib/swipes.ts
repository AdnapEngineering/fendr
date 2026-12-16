import * as z from 'zod/mini';

const KEY = 'fendr:swipes';

const savedSchema = z.object({
  version: z.literal(1),
  /** Fixes the deck's order, so a reload shows the same next car. */
  seed: z.number(),
  swipes: z.array(z.object({ car: z.string(), liked: z.boolean(), at: z.number() })),
});

export type Swipe = z.infer<typeof savedSchema>['swipes'][number];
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
      const saved = text ? savedSchema.safeParse(JSON.parse(text)) : null;
      if (saved?.success) return { seed: saved.data.seed, swipes: saved.data.swipes, saved: true };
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
