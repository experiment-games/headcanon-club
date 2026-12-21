import { describe, expect, it } from 'vitest';
import { LEVEL_NAMES } from '../level';
import { countFittingClues, createMystery, fits, type Mystery, TRAITS } from './mystery';

const MYSTERIES_PER_LEVEL = 60;

describe.each(LEVEL_NAMES)('a case at the level %s', (level) => {
  const mysteries = Array.from({ length: MYSTERIES_PER_LEVEL }, () => createMystery(level));

  it('fits only one of the suspects', () => {
    for (const { suspects, clues, culprit, wrongClueCount } of mysteries) {
      const wanted = clues.length - wrongClueCount;
      const fitting = suspects.filter((suspect) => countFittingClues(suspect, clues) === wanted);

      expect(fitting).toEqual([suspects[culprit]]);
      expect(Math.max(...suspects.map((suspect) => countFittingClues(suspect, clues)))).toBe(wanted);
    }
  });

  it('is never given away by a single clue', () => {
    for (const { suspects, clues } of mysteries) {
      for (const clue of clues) {
        expect(suspects.filter((suspect) => fits(suspect, clue)).length).toBeGreaterThan(1);
      }
    }
  });

  it('only leaves out innocent suspects for who has help, and never all of them', () => {
    for (const { suspects, culprit, innocents } of mysteries) {
      expect(innocents).not.toContain(culprit);
      expect(innocents.length).toBeGreaterThan(0);
      expect(innocents.length).toBeLessThan(suspects.length - 1);
    }
  });

  it('only has clues about something that can be seen', () => {
    for (const { trait, value } of mysteries.flatMap(({ clues }) => clues)) {
      expect(TRAITS[trait]).toContain(value);
      expect(value).not.toBe('none');
    }
  });
});

it('has more to think about at every level', () => {
  const mysteries = LEVEL_NAMES.map((level) => createMystery(level));
  const [easy, medium, hard] = mysteries;
  const countNots = ({ clues }: Mystery) => clues.filter(({ isNot }) => isNot).length;

  expect(medium.suspects.length).toBeGreaterThan(easy.suspects.length);
  expect(hard.suspects.length).toBeGreaterThan(medium.suspects.length);
  expect(mysteries.map(({ wrongClueCount }) => wrongClueCount)).toEqual([0, 0, 1, 1]);
  expect(mysteries.map(countNots)).toEqual([0, 1, 1, 2]);
});

it('has clues at very hard that each fit at least half of the suspects, so that no single one gives it away', () => {
  for (let i = 0; i < 50; i++) {
    const { suspects, clues } = createMystery('veryHard');

    for (const clue of clues) {
      expect(suspects.filter((suspect) => fits(suspect, clue)).length).toBeGreaterThanOrEqual(suspects.length / 2);
    }
  }
});
