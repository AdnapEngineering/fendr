import { useSyncExternalStore } from 'react';

const KEY = 'fendr:install';

/** Chrome's offer to install. It is not in TypeScript's own types, because Safari has no such thing. */
type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

/**
 * How this browser can install Fendr. "button": the browser will ask. "steps": only by hand, as on
 * every iPhone. "safari": not from here, because the page is open inside another app.
 */
export type InstallWay = 'button' | 'steps' | 'safari' | null;
type InstallState = { way: InstallWay; dismissed: boolean };

/** Whether Fendr is running as the installed app. */
export const isInstalled = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** An iPhone or iPad. iPads say they are Macs, but no Mac has a touch screen. */
export const isApplePhone = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function wayByHand(): InstallWay {
  if (isInstalled() || !isApplePhone()) return null;
  // Browsers say "Safari" somewhere in their name, and pages inside other apps do not.
  return /Safari\//.test(navigator.userAgent) ? 'steps' : 'safari';
}

function wasDismissed(): boolean {
  try {
    return window.localStorage.getItem(KEY) === 'dismissed';
  } catch {
    return false;
  }
}

let prompt: InstallPrompt | null = null;
let state: InstallState = { way: null, dismissed: false };
const listeners = new Set<() => void>();

function set(next: Partial<InstallState>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

/** Call once, as early as possible: the browser makes its offer only once, and not at a set time. */
export function watchInstall() {
  state = { way: wayByHand(), dismissed: wasDismissed() };
  window.addEventListener('beforeinstallprompt', event => {
    // Keeps Chrome's own bar from covering the deck. The results page offers it instead.
    event.preventDefault();
    prompt = event as InstallPrompt;
    set({ way: 'button' });
  });
  window.addEventListener('appinstalled', () => {
    prompt = null;
    set({ way: null });
  });
}

/** Asks the browser to install. It must come straight from a tap. */
export async function install() {
  const offer = prompt;
  if (!offer) return;
  // An offer can be used once. Chrome makes another if they say no.
  prompt = null;
  await offer.prompt();
  const { outcome } = await offer.userChoice;
  if (!prompt) set({ way: null });
  if (outcome === 'dismissed') dismissInstall();
}

/** "Not now": the card stays away for good, and the link at the top of the results remains. */
export function dismissInstall() {
  try {
    window.localStorage.setItem(KEY, 'dismissed');
  } catch {
    // Without storage it stays away until the page closes.
  }
  set({ dismissed: true });
}

/** Shows the card again for this visit, for someone who asked for it. */
export const reopenInstall = () => set({ dismissed: false });

export const useInstall = (): InstallState =>
  useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => state
  );
