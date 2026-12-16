import cars from 'virtual:catalog';
import { CarList } from './components/CarList';

export function App() {
  return (
    <main className="mx-auto max-w-5xl px-4 pt-8 pb-12">
      <h1 className="text-4xl font-black tracking-tight">Fendr</h1>
      <p className="mt-1 mb-6 max-w-prose">
        Find your kind of car. Swiping is on its way; these are the first {cars.length} cars. Prices
        are rough starting prices when new.
      </p>
      <CarList cars={cars} />
    </main>
  );
}
