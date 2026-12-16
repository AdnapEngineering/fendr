declare module 'virtual:catalog' {
  const cars: import('./lib/catalog').Car[];
  export default cars;
}
