import type { Car } from './catalog';
import type { Answer } from './taste';

/** One swipe, as a link carries it. */
export type SharedSwipe = { car: string; liked: boolean };
type NumberedCar = Pick<Car, 'id' | 'number'>;

/** The characters that mean the same in every part of a web address. */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** Two letters make 4096 values: this many cars, each liked or passed. */
export const MOST_NUMBERS = LETTERS.length ** 2 / 2;

/** Not "-" or "_" at the end of a link: some apps leave those out when they make it tappable. */
const LAST_LETTERS = LETTERS.length - 2;

/** A letter worked out from all the others, so that a link with a part missing is noticed. */
function checkLetter(code: string): string {
  let sum = 7;
  for (const letter of code) sum = (sum * 33 + LETTERS.indexOf(letter) + 1) % LAST_LETTERS;
  return LETTERS[sum]!;
}

/**
 * The swipes as text for a link: two letters for each, in order, then a check letter. Order matters,
 * because the results depend on when a pattern first showed.
 */
export function encodeSwipes(swipes: { car: NumberedCar; liked: boolean }[]): string {
  const code = swipes
    .map(({ car, liked }) => {
      const value = car.number * 2 + Number(liked);
      return LETTERS[Math.floor(value / LETTERS.length)]! + LETTERS[value % LETTERS.length]!;
    })
    .join('');
  return code + checkLetter(code);
}

/**
 * The swipes in a link, or in the part after its "#". Null if the link is damaged or has no swipes.
 * Cars that have left the deck are skipped.
 */
export function decodeSwipes(text: string, cars: NumberedCar[]): SharedSwipe[] | null {
  const all = text.trim().split('#').at(-1)!;
  const code = all.slice(0, -1);
  if (!/^([\w-]{2})+$/.test(code) || checkLetter(code) !== all.at(-1)) return null;
  const byNumber = new Map(cars.map(car => [car.number, car.id]));
  const swipes = new Map<string, SharedSwipe>();
  for (let i = 0; i < code.length; i += 2) {
    const value = LETTERS.indexOf(code[i]!) * LETTERS.length + LETTERS.indexOf(code[i + 1]!);
    const car = byNumber.get(Math.floor(value / 2));
    if (car && !swipes.has(car)) swipes.set(car, { car, liked: value % 2 === 1 });
  }
  return swipes.size ? [...swipes.values()] : null;
}

/** A link to these results. Browsers never send the part after "#", so no server sees the swipes. */
export const shareLink = (answers: Answer<Car>[]): string =>
  `${window.location.origin}/s#${encodeSwipes(answers)}`;

/**
 * Opens the phone's share sheet, or copies the text or link where there is none. Says what happened, so
 * that the page can show it if neither worked.
 */
export async function share(data: {
  title?: string;
  url?: string;
  text?: string;
}): Promise<'shared' | 'copied' | 'failed'> {
  if (navigator.share) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (error) {
      // They closed the share sheet.
      if ((error as Error).name === 'AbortError') return 'shared';
    }
  }
  try {
    await navigator.clipboard.writeText(data.text ?? data.url ?? '');
    return 'copied';
  } catch {
    return 'failed';
  }
}
