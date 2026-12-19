/** With the next card's own photo, this makes three downloads at a time. */
const LANES = 2;

const done = new Set<string>();
let waiting: string[] = [];
let active = 0;

async function fetchPhoto(url: string) {
  const image = new Image();
  image.fetchPriority = 'low';
  image.src = url;
  // A photo that failed can be tried again the next time it is wanted.
  await image.decode().catch(() => done.delete(url));
}

/** Whether any of these photos is on its way. */
export const isPreloading = () => active > 0;

/**
 * Fetches photos that will be needed soon, nearest first. Each call replaces the photos still
 * waiting but leaves running downloads alone, so fast swiping never piles up more than the limit.
 */
export function preload(urls: string[]) {
  waiting = urls.filter(url => !done.has(url));
  while (active < LANES && waiting.length) {
    const url = waiting.shift()!;
    done.add(url);
    active++;
    void fetchPhoto(url).finally(() => {
      active--;
      preload(waiting);
    });
  }
}
