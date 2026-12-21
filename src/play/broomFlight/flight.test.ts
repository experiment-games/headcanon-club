import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRandom } from '../../random';
import { getEase, type Level, LEVEL_NAMES } from '../level';
import { createFlight, type FlightEvent, REACH, RINGS_PER_FLIGHT, start, steerTo, updateFlight } from './flight';

const FRAME_SECONDS = 1 / 60;

/** How long it takes before someone looks again at where to go, and how far they are off. */
interface Skill {
  reactionSeconds: number;
  error: number;
}

const PERFECT: Skill = { reactionSeconds: 0, error: 0 };
const CHILD: Skill = { reactionSeconds: 0.45, error: 16 };

/** Flies for a while, and counts what happened. */
function fly(level: Level, seconds: number, { reactionSeconds, error }: Skill, hasHelp = false) {
  const ease = getEase(level, hasHelp);
  const flight = createFlight(ease);
  const counts: Record<FlightEvent, number> = { hit: 0, missed: 0, finished: 0 };
  let waited = 0;
  start(flight);

  for (let time = 0; time < seconds; time += FRAME_SECONDS) {
    const next = flight.rings.findLast(({ state }) => state === 'ahead');
    waited += FRAME_SECONDS;

    if (next && waited >= reactionSeconds) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * error;
      steerTo(flight, { x: next.x + Math.cos(angle) * distance, y: next.y + Math.sin(angle) * distance });
      waited = 0;
    }

    updateFlight(flight, ease, FRAME_SECONDS).forEach((event) => counts[event]++);
  }

  return counts;
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockImplementation(createRandom(1));
});

describe('a flight', () => {
  it('waits until the player is ready, who can try to steer in the meantime', () => {
    const flight = createFlight(0);
    const [{ distance }] = flight.rings;
    steerTo(flight, { x: 40, y: 10 });

    for (let i = 0; i < 300; i++) {
      expect(updateFlight(flight, 0, FRAME_SECONDS)).toEqual([]);
    }

    expect(flight.x).toBeCloseTo(40, 0);
    expect(flight.rings.map((ring) => ring.distance)).toEqual([distance]);
  });

  it('never goes further than the player can see', () => {
    const flight = createFlight(0);
    steerTo(flight, { x: 1000, y: -1000 });

    for (let i = 0; i < 300; i++) {
      updateFlight(flight, 0, FRAME_SECONDS);
    }

    expect([flight.x, flight.y].map(Math.round)).toEqual([REACH.x, -REACH.y]);
  });

  it.each(LEVEL_NAMES)('can be flown without a single mistake at the level %s', (level) => {
    const { hit, missed, finished } = fly(level, 120, PERFECT);

    expect(missed).toBe(0);
    expect(finished).toBe(Math.floor(hit / RINGS_PER_FLIGHT));
    expect(finished).toBeGreaterThan(6);
  });

  it('is finished after a number of rings, and a missed one only makes it take longer', () => {
    const { hit, missed, finished } = fly('hard', 240, CHILD);

    expect(missed).toBeGreaterThan(5);
    expect(finished).toBe(Math.floor(hit / RINGS_PER_FLIGHT));
    expect(finished).toBeGreaterThan(0);
  });

  it('gets harder with the level, and easier with help', () => {
    const getMissedShare = (level: Level, hasHelp = false) => {
      const { hit, missed } = fly(level, 300, CHILD, hasHelp);

      return missed / (hit + missed);
    };

    const [easy, medium, hard, veryHard] = LEVEL_NAMES.map((level) => getMissedShare(level));

    expect(easy).toBeLessThan(0.05);
    expect(medium).toBeGreaterThan(easy);
    expect(hard).toBeGreaterThan(medium);
    expect(veryHard).toBeGreaterThan(hard);
    expect(getMissedShare('hard', true)).toBeLessThan(hard);
  });
});
