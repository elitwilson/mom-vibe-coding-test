import { describe, it, expect } from 'vitest';
import { sum } from './example';

describe('sum', () => {
  it('adds up every value in the list', () => {
    expect(sum([1, 2, 3])).toBe(6);
  });

  it('returns zero for an empty list', () => {
    expect(sum([])).toBe(0);
  });

  it('runs in a Node environment with no DOM', () => {
    expect(typeof document).toBe('undefined');
  });
});
