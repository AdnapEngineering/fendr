import { expect, it } from 'vitest';
import {
  fuelLabel,
  groupLabel,
  groupPlural,
  nameLines,
  priceLabel,
  priceTerm,
  startLabel,
  yearsLabel,
} from './labels';

it.each([
  [2021, null, '2021 to now'],
  [2017, 2020, '2017 to 2020'],
  [2019, 2019, '2019'],
])('labels %s-%s as %s', (firstYear, lastYear, label) => {
  expect(yearsLabel({ firstYear, lastYear })).toBe(label);
});

it.each([
  [41_630, '$41,600'],
  [29_990, '$29,900'],
  [106_895, '$106,800'],
])('shows a start of %s as %s', (startsAt, label) => {
  expect(startLabel({ startsAt })).toBe(label);
});

it('labels a price band', () => {
  expect(priceLabel(2)).toBe('$30k to $45k');
});

it.each([
  [['electric'], 'Electric'],
  [['gas', 'hybrid'], 'Gas or hybrid'],
  [['gas', 'plug-in hybrid', 'diesel'], 'Gas, plug-in hybrid or diesel'],
  [['gas', 'hybrid', 'plug-in hybrid'], 'Gas, hybrid or plug-in'],
] as const)('labels fuels %j', (fuels, label) => {
  expect(fuelLabel([...fuels])).toBe(label);
});

it('says whether a price is today’s or the original one', () => {
  expect(priceTerm({ lastYear: null })).toBe('Starts around');
  expect(priceTerm({ lastYear: 2020 })).toBe('Price when new');
});

it.each([
  ['Bronco', ['Bronco']],
  ['MX-5 Miata', ['MX-5 Miata']],
  ['Taycan Cross Turismo', ['Taycan Cross', 'Turismo']],
  ['V60 Cross Country', ['V60 Cross', 'Country']],
  ['Extraordinarily', ['Extraordinarily']],
])('splits %s into %j', (name, lines) => {
  expect(nameLines(name)).toEqual(lines);
});

it('names a body style, a trait and a price, on a sign and in a sentence', () => {
  expect(groupLabel({ kind: 'body', value: 'off-road-suv' })).toBe('Off-road SUV');
  expect(groupPlural({ kind: 'body', value: 'off-road-suv' })).toBe('off-road SUVs');
  expect(groupLabel({ kind: 'trait', value: 'sporty' })).toBe('Sporty');
  expect(groupPlural({ kind: 'trait', value: 'sporty' })).toBe('sporty cars');
  expect(groupLabel({ kind: 'price', value: 1 })).toBe('Under $30k');
  expect(groupPlural({ kind: 'price', value: 2 })).toBe('cars that start at $30k to $45k');
});
