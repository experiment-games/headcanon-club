import { describe, expect, it } from 'vitest';
import { isWinter } from './season';

describe('winter', () => {
  it('goes from the start of December to the end of February', () => {
    expect(isWinter(new Date('2026-11-30T23:59:59Z'))).toBe(false);
    expect(isWinter(new Date('2026-12-01T00:00:00Z'))).toBe(true);
    expect(isWinter(new Date('2027-01-15T12:00:00Z'))).toBe(true);
    expect(isWinter(new Date('2028-02-29T23:59:59Z'))).toBe(true);
    expect(isWinter(new Date('2028-03-01T00:00:00Z'))).toBe(false);
  });

  it('is never in the middle of the year', () => {
    expect(isWinter(new Date('2026-07-01T12:00:00Z'))).toBe(false);
  });
});
