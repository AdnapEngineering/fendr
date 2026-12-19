// On its own because the browser needs it, and catalog.ts would bring the checking code along.

/** The price range a starting price falls in: 1 under $30k, 2 $30-45k, 3 $45-70k, 4 $70k and up. */
export const priceBand = (dollars: number): 1 | 2 | 3 | 4 =>
  dollars < 30_000 ? 1 : dollars < 45_000 ? 2 : dollars < 70_000 ? 3 : 4;
