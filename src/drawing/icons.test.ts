import { describe, expect, it } from 'vitest';
import { findIconProblems, ICON_NAMES } from './icons';

describe('icons', () => {
  it.each(ICON_NAMES)('has only known colours and the right size for "%s"', (name) => {
    expect(findIconProblems(name)).toEqual([]);
  });
});
