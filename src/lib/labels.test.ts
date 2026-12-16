import { expect, it } from 'vitest';
import { fuelLabel, priceLabel, priceTerm, yearsLabel } from './labels';

it.each([
  [2021, null, '2021 to now'],
  [2017, 2020, '2017 to 2020'],
  [2019, 2019, '2019'],
])('labels %s-%s as %s', (firstYear, lastYear, label) => {
  expect(yearsLabel({ firstYear, lastYear })).toBe(label);
});

it('labels a price band', () => {
  expect(priceLabel(2)).toBe('$30k to $45k');
});

it.each([
  [['electric'], 'Electric'],
  [['gas', 'hybrid'], 'Gas or hybrid'],
  [['gas', 'plug-in hybrid', 'diesel'], 'Gas, plug-in hybrid or diesel'],
] as const)('labels fuels %j', (fuels, label) => {
  expect(fuelLabel([...fuels])).toBe(label);
});

it('says whether a price is today’s or the original one', () => {
  expect(priceTerm({ lastYear: null })).toBe('Starts around');
  expect(priceTerm({ lastYear: 2020 })).toBe('Price when new');
});
