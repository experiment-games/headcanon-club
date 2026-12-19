import { describe, expect, it } from 'vitest';
import { createRandomName, FIRST_NAMES, isValidName, LAST_NAMES } from './names';

describe.each([
  ['first names', FIRST_NAMES],
  ['last names', LAST_NAMES],
])('%s', (_list, names) => {
  it('are in alphabetical order, without duplicates', () => {
    expect(names).toEqual([...new Set(names)].sort());
  });

  it('are single words without digits', () => {
    for (const name of names) {
      expect(name).toMatch(/^[A-Z][a-z]+$/);
    }
  });
});

describe('isValidName', () => {
  it('accepts a random name', () => {
    expect(isValidName(createRandomName())).toBe(true);
  });

  it('refuses words that are not in the lists', () => {
    expect(isValidName('Brave Stranger')).toBe(false);
    expect(isValidName('Brave Fox Fox')).toBe(false);
  });
});
