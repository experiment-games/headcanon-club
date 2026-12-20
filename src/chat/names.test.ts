import { describe, expect, it } from 'vitest';
import { FIRST_NAMES, LAST_NAMES, MAXIMUM_NAME_LENGTH, tidyPlayerName } from './names';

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

describe('tidyPlayerName', () => {
  it.each([
    ['  Noor  ', 'Noor'],
    ['Super   Sam', 'Super Sam'],
    ['Zoë 2', 'Zoë 2'],
    ['   ', ''],
  ])('makes "%s" into "%s"', (text, name) => {
    expect(tidyPlayerName(text)).toBe(name);
  });

  it('makes a long name fit', () => {
    expect(tidyPlayerName('a'.repeat(99))).toHaveLength(MAXIMUM_NAME_LENGTH);
  });

  it('keeps every made-up name whole', () => {
    const longestName = [FIRST_NAMES, LAST_NAMES]
      .map((names) => names.reduce((longest, name) => (name.length > longest.length ? name : longest)))
      .join(' ');

    expect(tidyPlayerName(longestName)).toBe(longestName);
  });
});
