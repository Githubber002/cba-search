import { describe, expect, it } from 'vitest';
import { COUNTRY_SEARCHES } from './topics';

describe('country search shortcuts', () => {
  it.each([
    'India', 'China', 'Japan', 'South Korea', 'Thailand',
    'Hong Kong', 'Taiwan', 'Vietnam', 'Germany', 'Netherlands',
  ])('searches retail and e-commerce in %s', country => {
    expect(COUNTRY_SEARCHES.find(item => item.label === country)?.query)
      .toBe(`retail and e-commerce in ${country}`);
  });
});