import cars from 'virtual:catalog';
import { useEffect, useSyncExternalStore } from 'react';
import { Link, Route, Switch, useRoute } from 'wouter';
import { CarList } from './components/CarList';
import { Logo } from './components/Logo';
import { SwipeScreen } from './components/SwipeScreen';
import { createSwipeStore } from './lib/swipes';

const store = createSwipeStore(() => window.localStorage);

export function App() {
  const state = useSyncExternalStore(store.subscribe, store.get);
  const [onCars] = useRoute('/cars');
  useEffect(() => {
    const onStorage = (event: StorageEvent) => store.reload(event.key);
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <header
        className={`mx-auto flex w-full items-center justify-between px-4 py-1 short:py-0 ${onCars ? 'max-w-3xl' : 'max-w-[26rem]'}`}
      >
        <Link href="/" aria-label="Fendr" className="flex min-h-11 items-center rounded">
          <Logo className="h-7" />
        </Link>
        <Link
          href={onCars ? '/' : '/cars'}
          className="flex min-h-11 items-center rounded underline"
        >
          {onCars ? 'Back to swiping' : 'Photo credits'}
        </Link>
      </header>
      <Switch>
        <Route path="/cars">
          <CarList cars={cars} />
        </Route>
        <Route>
          <SwipeScreen cars={cars} state={state} store={store} />
        </Route>
      </Switch>
    </div>
  );
}
