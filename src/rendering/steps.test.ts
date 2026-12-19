import { describe, expect, it, vi } from 'vitest';
import { runSteps, splitIntoSteps } from './steps';

describe('splitIntoSteps', () => {
  it.each([0, 1, 5, 12, 13])('handles all of %i items once and in order', (length) => {
    const items = Array.from({ length }, (_value, i) => i);
    const handled: number[] = [];
    splitIntoSteps(
      5,
      () => items,
      (part) => handled.push(...part),
    ).forEach((step) => step());

    expect(handled).toEqual(items);
  });

  it('only makes the list once, when it starts', () => {
    const listItems = vi.fn(() => [1, 2, 3]);
    const steps = splitIntoSteps(3, listItems, () => {});
    expect(listItems).not.toHaveBeenCalled();

    steps.forEach((step) => step());
    expect(listItems).toHaveBeenCalledTimes(1);
  });
});

describe('runSteps', () => {
  it('stops when the time is up, and goes on from there', () => {
    let time = 0;
    const done: number[] = [];

    const steps = [0, 1, 2, 3, 4].map((i) => () => {
      time += 4;
      done.push(i);
    });

    expect(runSteps(steps, 0, 10, () => time)).toBe(3);
    expect(runSteps(steps, 3, 10, () => time)).toBe(5);
    expect(done).toEqual([0, 1, 2, 3, 4]);
  });

  it('always does one, also when that takes too long', () => {
    let time = 0;
    const steps = [() => (time += 50), () => (time += 50)];
    expect(runSteps(steps, 0, 10, () => time)).toBe(1);
    expect(runSteps(steps, 2, 10, () => time)).toBe(2);
  });
});
