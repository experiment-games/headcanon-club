import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  countPlayTime,
  findWarning,
  getLimits,
  getPlayedSeconds,
  getSecondsLeft,
  giveExtraTime,
  listDoings,
  listWeek,
  restorePlayTime,
  savePlayTime,
  setLimits,
} from './playTime';

const MINUTE = 60;

/** A Friday, so that the next day is in the weekend. */
const FRIDAY = new Date(2026, 11, 18, 16, 30);
const SATURDAY = new Date(2026, 11, 19, 9);

let items: Map<string, string>;

beforeEach(() => {
  items = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  });
  restorePlayTime();
});

afterEach(() => vi.unstubAllGlobals());

describe('the time that a child has', () => {
  it('has no end without a limit', () => {
    countPlayTime(600 * MINUTE, 'fishing', FRIDAY);

    expect(getSecondsLeft(FRIDAY)).toBeNull();
    expect(findWarning(null)).toBeNull();
  });

  it('is another one in the weekend', () => {
    setLimits({ schoolDay: 30, weekend: 90 });

    expect(getSecondsLeft(FRIDAY)).toBe(30 * MINUTE);
    expect(getSecondsLeft(SATURDAY)).toBe(90 * MINUTE);
    expect(getSecondsLeft(new Date(2026, 11, 20))).toBe(90 * MINUTE);
    expect(getSecondsLeft(new Date(2026, 11, 21))).toBe(30 * MINUTE);
  });

  it('gets less with everything they do, and starts again the next day', () => {
    setLimits({ schoolDay: 30, weekend: 30 });
    countPlayTime(10 * MINUTE, 'fishing', FRIDAY);
    countPlayTime(5 * MINUTE, 'building', FRIDAY);

    expect(getSecondsLeft(FRIDAY)).toBe(15 * MINUTE);
    expect(getSecondsLeft(SATURDAY)).toBe(30 * MINUTE);
  });

  it('can be made longer for one day', () => {
    setLimits({ schoolDay: 30, weekend: 30 });
    giveExtraTime(15, FRIDAY);

    expect(getSecondsLeft(FRIDAY)).toBe(45 * MINUTE);
    expect(getSecondsLeft(SATURDAY)).toBe(30 * MINUTE);
  });

  it('is as long as promised for who already played too long', () => {
    setLimits({ schoolDay: 30, weekend: 30 });
    countPlayTime(50 * MINUTE + 20, 'fishing', FRIDAY);
    giveExtraTime(15, FRIDAY);

    expect(getSecondsLeft(FRIDAY)).toBeGreaterThanOrEqual(15 * MINUTE);
    expect(getSecondsLeft(FRIDAY)).toBeLessThan(16 * MINUTE);
  });

  it.each([
    [11 * MINUTE, null],
    [10 * MINUTE, 10],
    [3 * MINUTE, 10],
    [2 * MINUTE, 2],
    [-30, 2],
  ])('has the right warning with %i seconds left', (secondsLeft, warning) => {
    expect(findWarning(secondsLeft)).toBe(warning);
  });
});

describe('what parents can see', () => {
  it('is a whole week, with today at the end', () => {
    countPlayTime(5 * MINUTE, 'fishing', FRIDAY);
    countPlayTime(20 * MINUTE, 'cafe', SATURDAY);
    const week = listWeek(SATURDAY);

    expect(week).toHaveLength(7);
    expect(week.map(({ seconds }) => seconds / MINUTE)).toEqual([0, 0, 0, 0, 0, 5, 20]);
    expect(week[6].date.getDate()).toBe(19);
    expect(week[0].date.getDate()).toBe(13);
  });

  it('is also a whole week around the start of a year and when the clock changes', () => {
    for (const today of [new Date(2027, 0, 2, 12), new Date(2026, 2, 30, 12), new Date(2026, 9, 26, 0, 30)]) {
      const dates = listWeek(today).map(({ date }) => date.getDate());

      expect(new Set(dates).size).toBe(7);
      expect(dates[6]).toBe(today.getDate());
    }
  });

  it('starts with what they did longest, without older weeks', () => {
    countPlayTime(99 * MINUTE, 'hurdles', new Date(2026, 11, 10));
    countPlayTime(5 * MINUTE, 'fishing', FRIDAY);
    countPlayTime(8 * MINUTE, 'building', FRIDAY);
    countPlayTime(6 * MINUTE, 'fishing', SATURDAY);

    expect(listDoings(SATURDAY)).toEqual([
      { doing: 'fishing', seconds: 11 * MINUTE },
      { doing: 'building', seconds: 8 * MINUTE },
    ]);
  });
});

describe('what is saved', () => {
  it('is still there the next time', () => {
    setLimits({ schoolDay: 45, weekend: null });
    countPlayTime(12 * MINUTE, 'fishing', FRIDAY);
    giveExtraTime(15, FRIDAY);
    restorePlayTime();

    expect(getLimits()).toEqual({ schoolDay: 45, weekend: null });
    expect(getSecondsLeft(FRIDAY)).toBe(48 * MINUTE);
  });

  it('only goes back two weeks', () => {
    for (let i = 1; i <= 30; i++) {
      countPlayTime(MINUTE, 'fishing', new Date(2026, 10, i));
    }

    savePlayTime();
    restorePlayTime();

    expect(getPlayedSeconds(new Date(2026, 10, 30))).toBe(MINUTE);
    expect(getPlayedSeconds(new Date(2026, 10, 16))).toBe(0);
  });

  it.each([
    'nonsense',
    '5',
    '{"version":1}',
    '{"version":1,"limits":{"schoolDay":-5,"weekend":"a lot"},"days":[null,{"date":"today"},{"date":"2026-12-18"}]}',
    '{"version":1,"limits":null,"days":[{"date":"2026-12-18","extraMinutes":0,"played":{"fishing":"long"}}]}',
  ])('never locks anyone out when it is damaged: %s', (text) => {
    setLimits({ schoolDay: 15, weekend: 15 });
    const [key] = items.keys();
    items.set(key, text);
    restorePlayTime();

    expect(getSecondsLeft(FRIDAY)).toBeNull();
    expect(getPlayedSeconds(FRIDAY)).toBe(0);
  });
});
