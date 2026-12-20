import { describe, expect, it } from 'vitest';
import { chooseSnow, isWinter, season, simplifySnowChoice } from './season';
import { findRegion } from './timeZones';

const MONTHS = Array.from({ length: 12 }, (_month, i) => i);

function listWinterMonths(timeZone: string): number[] {
  return MONTHS.filter((month) => isWinter(new Date(2026, month, 15), timeZone));
}

describe('winter', () => {
  it.each([
    'Europe/Amsterdam',
    'America/New_York',
    'Asia/Tokyo',
    'Asia/Kolkata',
    'Asia/Calcutta',
    'America/Indiana/Indianapolis',
  ])('is at the end and the start of the year in %s', (timeZone) => {
    expect(listWinterMonths(timeZone)).toEqual([0, 1, 11]);
  });

  it.each([
    'Australia/Sydney',
    'Australia/Brisbane',
    'Pacific/Auckland',
    'Africa/Johannesburg',
    'America/Sao_Paulo',
    'America/Argentina/Buenos_Aires',
    'America/Buenos_Aires',
    'America/Santiago',
  ])('is in the middle of the year in %s', (timeZone) => {
    expect(listWinterMonths(timeZone)).toEqual([5, 6, 7]);
  });

  it.each(['Asia/Singapore', 'Asia/Jakarta', 'Africa/Nairobi', 'America/Bogota', 'Asia/Saigon', 'Pacific/Honolulu'])(
    'never comes in %s',
    (timeZone) => {
      expect(listWinterMonths(timeZone)).toEqual([]);
    },
  );

  it.each(['', 'UTC', 'Etc/GMT+3', 'Mars/Olympus'])('is as in the north for the unknown zone "%s"', (timeZone) => {
    expect(findRegion(timeZone)).toBe('north');
  });

  it('starts on the first day of a month and ends on the last one', () => {
    expect(isWinter(new Date(2026, 10, 30, 23, 59), 'Europe/Amsterdam')).toBe(false);
    expect(isWinter(new Date(2026, 11, 1), 'Europe/Amsterdam')).toBe(true);
    expect(isWinter(new Date(2028, 1, 29, 23, 59), 'Europe/Amsterdam')).toBe(true);
    expect(isWinter(new Date(2028, 2, 1), 'Europe/Amsterdam')).toBe(false);
    expect(isWinter(new Date(2026, 4, 31, 23, 59), 'Australia/Sydney')).toBe(false);
    expect(isWinter(new Date(2026, 5, 1), 'Australia/Sydney')).toBe(true);
  });
});

describe('the choice of the player', () => {
  it('goes before the season, until it is the same', () => {
    const isWinterOutside = season.isWinter;
    chooseSnow(!isWinterOutside);
    expect(season.isWinter).toBe(!isWinterOutside);

    chooseSnow(null);
    expect(season.isWinter).toBe(isWinterOutside);
    expect(simplifySnowChoice(isWinterOutside)).toBeNull();
    expect(simplifySnowChoice(!isWinterOutside)).toBe(!isWinterOutside);
    expect(simplifySnowChoice(null)).toBeNull();
  });
});
