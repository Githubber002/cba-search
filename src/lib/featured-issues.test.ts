import { describe, expect, it } from 'vitest';
import { FEATURED_ISSUE_SLUGS, pickRandomItems } from './featured-issues';

describe('pickRandomItems', () => {
  it('picks four unique issues from the curated homepage list', () => {
    const randomValues = [0, 0.5, 0.25, 0.75];
    let call = 0;
    const picked = pickRandomItems(
      FEATURED_ISSUE_SLUGS,
      4,
      () => randomValues[call++] ?? 0,
    );

    expect(picked).toHaveLength(4);
    expect(new Set(picked).size).toBe(4);
    expect(picked.every((slug) => FEATURED_ISSUE_SLUGS.includes(slug))).toBe(true);
  });
});
