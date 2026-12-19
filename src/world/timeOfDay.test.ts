import { describe, expect, it } from 'vitest';
import { formatHour, getLocalHour } from './timeOfDay';

describe('time of day', () => {
  it('is the local time of the player', () => {
    expect(getLocalHour(new Date(2026, 5, 1, 0, 0, 0))).toBe(0);
    expect(getLocalHour(new Date(2026, 5, 1, 18, 30, 0))).toBe(18.5);
  });

  it('shows every minute of the day as it is on the clock', () => {
    for (let i = 0; i < 24 * 60; i++) {
      const hours = Math.floor(i / 60);
      const minutes = i % 60;
      const expected = [hours, minutes].map((amount) => String(amount).padStart(2, '0')).join(':');

      expect(formatHour(getLocalHour(new Date(2026, 5, 1, hours, minutes, 0)))).toBe(expected);
      expect(formatHour(getLocalHour(new Date(2026, 5, 1, hours, minutes, 59)))).toBe(expected);
    }
  });
});
