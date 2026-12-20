import { describe, expect, it } from 'vitest';
import { getEase, LEVEL_NAMES } from '../level';
import {
  createRun,
  findNextObstacle,
  getSpeed,
  JUMP_SECONDS,
  press,
  type Run,
  type RunEvent,
  TRICKS_PER_LINE,
  updateRun,
} from './run';

const FRAME_SECONDS = 1 / 60;

/** Plays for a while, and does something every frame. */
function skate(run: Run, ease: number, seconds: number, act: () => RunEvent[] = () => []): RunEvent[] {
  const events: RunEvent[] = [];

  for (let i = 0; i < seconds / FRAME_SECONDS; i++) {
    events.push(...act(), ...updateRun(run, ease, FRAME_SECONDS));
  }

  return events;
}

/** Someone who jumps in time, and turns around when they are at their highest. */
function createSkater(run: Run, ease: number, turns = true): () => RunEvent[] {
  return () => {
    const distance = findNextObstacle(run) - run.x;

    if (run.state === 'ground' && distance < getSpeed(ease) * 0.13) {
      return press(run);
    }

    return turns && run.state === 'air' && run.hasJumped && run.airSeconds < JUMP_SECONDS * 0.12 && run.spin === null
      ? press(run)
      : [];
  };
}

function count(events: RunEvent[], wanted: RunEvent): number {
  return events.filter((event) => event === wanted).length;
}

describe('a run over the roofs', () => {
  it('waits until the player is ready', () => {
    const run = createRun(2);

    expect(skate(run, 2, 5)).toEqual([]);
    expect(run.x).toBe(0);
    press(run);
    skate(run, 2, 0.5);
    expect(run.x).toBeGreaterThan(0);
  });

  describe.each(LEVEL_NAMES)('at the level %s', (level) => {
    it.each([false, true])('can be won, with help: %s', (hasHelp) => {
      const ease = getEase(level, hasHelp);
      const run = createRun(ease);
      press(run);
      const events = skate(run, ease, 180, createSkater(run, ease));

      expect(count(events, 'finished')).toBeGreaterThanOrEqual(3);
      expect(count(events, 'missed')).toBeLessThan(count(events, 'trick') / 8);
    });

    it('never has a gap that is too wide for a jump', () => {
      const ease = getEase(level, false);
      const run = createRun(ease);
      press(run);

      expect(count(skate(run, ease, 180, createSkater(run, ease, false)), 'missed')).toBe(0);
    });
  });

  it('brings someone who falls back on a roof, again and again', () => {
    const run = createRun(1.5);
    press(run);
    const events = skate(run, 1.5, 30);

    expect(count(events, 'missed')).toBeGreaterThan(5);
    expect(count(events, 'trick')).toBe(0);
  });

  it('starts the row of tricks again after a landing halfway a turn', () => {
    const run = createRun(3);
    press(run);
    run.trickCount = TRICKS_PER_LINE - 1;
    press(run);
    skate(run, 3, JUMP_SECONDS * 0.85);
    press(run);

    expect(skate(run, 3, 0.3)).toContain('missed');
    expect(run.trickCount).toBe(0);
  });

  it('lets someone jump who is a moment too late, also to a higher roof', () => {
    for (let i = 0; i < 40; i++) {
      const run = createRun(0);
      press(run);
      skate(run, 0, 1.6, () => (run.state === 'air' && run.airSeconds > 0.03 && !run.hasJumped ? press(run) : []));

      expect([run.state, run.hasJumped]).toEqual(['air', true]);
    }
  });
});
