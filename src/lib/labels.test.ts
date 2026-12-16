import { expect, it } from 'vitest';
import { priceLabel, yearsLabel } from './labels';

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
