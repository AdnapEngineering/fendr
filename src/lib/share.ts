/** One swipe, as a link carries it. */
export type SharedSwipe = { car: string; liked: boolean };

/** More than the deck will ever hold. Stops a made-up link from filling the phone. */
const MOST = 500;
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * The swipes as text for a link: car ids in order, with "~" before a pass. Order matters, because
 * the results depend on when a pattern first showed.
 */
export const encodeSwipes = (swipes: SharedSwipe[]): string =>
  swipes.map(({ car, liked }) => (liked ? car : `~${car}`)).join('.');

/** The swipes in a link or in the part after its "#", or null if it holds none. */
export function decodeSwipes(text: string): SharedSwipe[] | null {
  const code = text.trim().split('#').at(-1)!;
  const swipes = new Map<string, SharedSwipe>();
  for (const part of code.split('.').slice(0, MOST)) {
    const liked = !part.startsWith('~');
    const car = liked ? part : part.slice(1);
    if (!ID.test(car)) return null;
    if (!swipes.has(car)) swipes.set(car, { car, liked });
  }
  return [...swipes.values()];
}

/** A link to these results. Browsers never send the part after "#", so no server sees the swipes. */
export const shareLink = (swipes: SharedSwipe[]): string =>
  `${window.location.origin}/shared#${encodeSwipes(swipes)}`;

/**
 * Opens the phone's share sheet, or copies the link where there is none. Says what happened, so
 * that the page can show the link itself if neither worked.
 */
export async function share(url: string): Promise<'shared' | 'copied' | 'failed'> {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'My kind of car, from Fendr', url });
      return 'shared';
    } catch (error) {
      // They closed the share sheet.
      if ((error as Error).name === 'AbortError') return 'shared';
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
