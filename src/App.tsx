import cars from 'virtual:catalog';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, Redirect, Route, Switch, useLocation, useRoute } from 'wouter';
import { CarList } from './components/CarList';
import { INSTALL_CARD } from './components/InstallCard';
import { Logo } from './components/Logo';
import { NotFound } from './components/NotFound';
import { RestoreScreen, SharedScreen } from './components/SharedScreen';
import { SwipeScreen } from './components/SwipeScreen';
import { TestScreen } from './components/TestScreen';
import { install, isApplePhone, isInstalled, reopenInstall, useInstall } from './lib/install';
import { createSwipeStore } from './lib/swipes';

const headerLink = 'flex min-h-11 items-center rounded underline';
const store = createSwipeStore(() => window.localStorage);

/** Stays at the top of the results, so that "Not now" is never the last chance. */
function InstallLink() {
  const { way } = useInstall();
  if (!way) return null;
  return (
    <button
      type="button"
      className={headerLink}
      onClick={() => {
        if (way === 'button') return void install();
        reopenInstall();
        // The card may only now be on the page.
        requestAnimationFrame(() =>
          document.getElementById(INSTALL_CARD)?.scrollIntoView({ block: 'center' })
        );
      }}
    >
      Install
    </button>
  );
}

const home = document.title;
const TITLES: Record<string, string> = {
  '/': home,
  '/cars': 'About and photo credits | Fendr',
  '/s': 'Shared results | Fendr',
  '/restore': 'Bring your likes | Fendr',
  '/test': 'Help test Fendr | Fendr',
};

/** Does what a browser does for a new page: names it, and moves focus to it. */
function usePageChange() {
  const [path] = useLocation();
  const last = useRef(path);
  useEffect(() => {
    // The routes allow either case and a slash at the end.
    const page = path.toLowerCase().replace(/(.)\/$/, '$1');
    document.title = TITLES[page] ?? 'Page not found | Fendr';
    // Not on arrival, which should not move focus.
    if (path === last.current) return;
    last.current = path;
    const main = document.querySelector('main');
    main?.setAttribute('tabindex', '-1');
    main?.focus({ preventScroll: true });
  }, [path]);
}

export function App() {
  usePageChange();
  const state = useSyncExternalStore(store.subscribe, store.get);
  const [onCars] = useRoute('/cars');
  const [onDeck] = useRoute('/');
  const [onShared] = useRoute('/s');
  const [onTest] = useRoute('/test');
  // Someone testing goes back to the test, not to their own deck.
  const [deck, setDeck] = useState('/');
  const [atResults, setAtResults] = useState(false);
  // The results spread out on a computer, and the header goes with them.
  const width = onCars
    ? 'max-w-3xl'
    : atResults || onShared
      ? 'max-w-[26rem] lg:max-w-5xl'
      : 'max-w-[26rem]';
  // An iPhone gives the installed app its own storage, so it starts empty.
  const canRestore = onDeck && !state.swipes.length && isInstalled() && isApplePhone();
  useEffect(() => {
    const onStorage = (event: StorageEvent) => store.reload(event.key);
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <header
        className={`mx-auto flex w-full items-center justify-between px-4 py-1 short:py-0 ${width}`}
      >
        <Link href="/" aria-label="Fendr" className="flex min-h-11 items-center rounded">
          <Logo className="h-7" />
        </Link>
        <nav className="flex gap-5">
          {atResults && <InstallLink />}
          {canRestore && (
            <Link href="/restore" className={headerLink}>
              Bring my likes
            </Link>
          )}
          {/* Always here: the licenses ask for credit, and the cards no longer have any. */}
          <Link
            href={onCars ? deck : '/cars'}
            onClick={() => !onCars && setDeck(onTest ? '/test' : '/')}
            className={headerLink}
          >
            {onCars ? 'Back to swiping' : canRestore ? 'Credits' : 'About & credits'}
          </Link>
        </nav>
      </header>
      <Switch>
        <Route path="/cars">
          <CarList cars={cars} />
        </Route>
        <Route path="/s">
          <SharedScreen cars={cars} state={state} store={store} />
        </Route>
        <Route path="/restore">
          <RestoreScreen cars={cars} store={store} />
        </Route>
        <Route path="/test">
          <TestScreen cars={cars} />
        </Route>
        <Route path="/">
          <SwipeScreen cars={cars} state={state} store={store} onResults={setAtResults} />
        </Route>
        {/* The saved app answers this one itself, where the server would send it to "/". */}
        <Route path="/index.html">
          <Redirect to="/" replace />
        </Route>
        <Route>
          <NotFound />
        </Route>
      </Switch>
    </div>
  );
}
