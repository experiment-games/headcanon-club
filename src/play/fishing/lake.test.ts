import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRandom } from '../../random';
import { getEase, LEVEL_NAMES, MAXIMUM_EASE } from '../level';
import {
  aimAt,
  createLake,
  getFishDepth,
  getReach,
  type Lake,
  type LakeEvent,
  LINE_X,
  press,
  updateLake,
  WATER,
} from './lake';

const FRAME_SECONDS = 1 / 60;
const EASE = getEase('medium', false);

/** Runs until something happens, or until the time is over. Returns everything that did. */
function runFor(lake: Lake, seconds: number, ease = EASE, onFrame = () => {}, stopAt?: () => boolean): LakeEvent[] {
  const events: LakeEvent[] = [];

  for (let time = 0; time < seconds && !stopAt?.(); time += FRAME_SECONDS) {
    onFrame();
    events.push(...updateLake(lake, ease, FRAME_SECONDS));
  }

  return events;
}

/** Throws in the bait, and holds it in front of the nearest fish that swims towards it. */
function attractFish(lake: Lake, ease = EASE): void {
  runFor(lake, 5, ease, undefined, () => lake.phase === 'ready');
  press(lake);

  const follow = () => {
    const [nearest] = lake.fish
      .filter(({ x, direction }) => (LINE_X - x) * direction > 0)
      .toSorted((first, second) => Math.abs(first.x - LINE_X) - Math.abs(second.x - LINE_X));

    if (nearest) {
      aimAt(lake, getFishDepth(nearest, ease));
    }
  };

  runFor(lake, 60, ease, follow, () => lake.visitor !== null);
  expect(lake.visitor).not.toBeNull();
}

/** Catches or misses the next fish, by pulling this long after it bites. */
function fish(lake: Lake, pullSeconds: number, ease = EASE): LakeEvent[] {
  attractFish(lake, ease);
  runFor(lake, 10, ease, undefined, () => lake.visitor?.isBiting === true);
  const events = runFor(lake, pullSeconds, ease);
  press(lake);

  return [...events, ...runFor(lake, 10, ease, undefined, () => lake.phase === 'ready')];
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockImplementation(createRandom(1));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the bait', () => {
  it('waits above the water before every cast, for as long as the player likes', () => {
    const lake = createLake();
    expect(runFor(lake, 60)).toEqual([]);
    expect(lake).toMatchObject({ phase: 'ready', visitor: null });
    expect(lake.baitDepth).toBeLessThan(0);

    fish(lake, 0.3);
    expect(runFor(lake, 60)).toEqual([]);
    expect(lake.phase).toBe('ready');
  });

  it('stays in the water, wherever the player points', () => {
    const lake = createLake();
    press(lake);

    for (const depth of [-500, 500]) {
      aimAt(lake, depth);
      expect(lake.targetDepth).toBeGreaterThan(0);
      expect(lake.targetDepth).toBeLessThan(WATER.depth);
    }
  });
});

describe('a fish', () => {
  it('is caught by pulling while it bites', () => {
    const lake = createLake();
    const { length } = lake.fish;

    for (let i = 0; i < 10; i++) {
      expect(fish(lake, 0.3)).toEqual(['caught']);
      expect(lake.fish).toHaveLength(length);
    }
  });

  it('gets away from someone who pulls while it nibbles', () => {
    const lake = createLake();
    attractFish(lake);
    press(lake);

    expect(runFor(lake, 2)).toEqual(['missed']);
    expect(lake.phase).toBe('ready');
  });

  it('gets away from someone who is too late, and then waits for nobody', () => {
    const lake = createLake();
    attractFish(lake);

    expect(runFor(lake, 120)).toEqual(['missed']);
  });

  it('never gets caught by pulling all the time', () => {
    for (const ease of [0, EASE, MAXIMUM_EASE]) {
      const lake = createLake();
      const events = runFor(lake, 300, ease, () => press(lake));

      expect(events).toContain('missed');
      expect(events).not.toContain('caught');
    }
  });

  it('is left alone by pulling while there is none at the bait', () => {
    const lake = createLake();
    press(lake);
    lake.fish = [];
    runFor(lake, 2, EASE, () => press(lake));

    expect(lake.phase).toBe('fishing');
  });
});

describe('the levels', () => {
  it.each(LEVEL_NAMES)('can all be won by someone with normal reactions, such as %s', (level) => {
    const lake = createLake();
    const ease = getEase(level, false);

    for (let i = 0; i < 5; i++) {
      expect(fish(lake, 0.35, ease)).toEqual(['caught']);
    }
  });

  it('leave less time to pull and less reach when they are harder, and more with help', () => {
    const eases = LEVEL_NAMES.flatMap((level) => [getEase(level, true), getEase(level, false)]);
    const sortedEases = eases.toSorted((first, second) => second - first);

    const biteSeconds = sortedEases.map((ease) => {
      const lake = createLake();
      attractFish(lake, ease);
      runFor(lake, 10, ease, undefined, () => lake.visitor?.isBiting === true);

      return lake.visitor!.secondsLeft;
    });

    for (const values of [biteSeconds, sortedEases.map(getReach)]) {
      expect(values).toEqual(values.toSorted((first, second) => second - first));
      expect(new Set(values).size).toBe(values.length);
    }
  });
});
