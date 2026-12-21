import { describe, expect, it, vi } from 'vitest';
import { createRandom } from '../../random';
import { type Level, LEVEL_NAMES, LEVELS, MAXIMUM_EASE } from '../level';
import {
  BUMP_OVERLAP,
  CLEAR_DISTANCE,
  COURSE_LENGTH,
  createRace,
  getCount,
  isOver,
  OBSTACLE_SIZES,
  type Race,
  type RaceEvent,
  RAFT_SIZE,
  REACH,
  startRace,
  steerTo,
  updateRace,
} from './race';

const FRAME_SECONDS = 1 / 60;
const LONGEST_RACE = 90;

/** Where a player steers to. */
type Steer = (race: Race) => number;

/** Goes through the middle of every row, and looks a bit later at the next one than the rivals do. */
const steerWell: Steer = ({ rafts: [player], rows }) =>
  (rows.find(({ distance }) => distance > player.distance - CLEAR_DISTANCE) ?? { gap: player.x }).gap;

function play(race: Race, steer: Steer): { events: RaceEvent[]; seconds: number } {
  const events: RaceEvent[] = [];
  let seconds = 0;
  startRace(race);

  while (race.phase !== 'finished' && seconds < LONGEST_RACE) {
    steerTo(race, steer(race));
    events.push(...updateRace(race, FRAME_SECONDS));
    seconds += FRAME_SECONDS;
  }

  return { events, seconds };
}

function getWinShare(level: Level, createSteer: () => Steer, raceCount: number): number {
  const wins = Array.from({ length: raceCount }, () => {
    const { events } = play(createRace(LEVELS[level].ease), createSteer());

    return events.includes('won');
  });

  return wins.filter(Boolean).length / raceCount;
}

/** Someone who is still learning: misses some rows, and never sees a current. */
function createBeginner(missChance: number): Steer {
  const misses = new Map<number, number>();

  return (race) => {
    const gap = steerWell(race);

    if (!misses.has(gap)) {
      misses.set(gap, Math.random() < missChance ? (Math.random() < 0.5 ? -1 : 1) * 34 : 0);
    }

    return gap + misses.get(gap)!;
  };
}

describe.each([...LEVEL_NAMES.map((level) => LEVELS[level].ease), MAXIMUM_EASE])('a course with ease %s', (ease) => {
  it('always has a way through that a raft can get to in time', () => {
    for (let i = 0; i < 60; i++) {
      const { events } = play(createRace(ease), steerWell);

      expect(events.filter((event) => event === 'bumped')).toEqual([]);
    }
  });

  it('keeps everything that is in the way on the water', () => {
    for (const { obstacles, gap } of createRace(ease).rows) {
      expect(Math.abs(gap)).toBeLessThan(REACH);
      expect(obstacles.length).toBeGreaterThan(0);
      expect(obstacles.every(({ x }) => Math.abs(x) < REACH + 45)).toBe(true);
    }
  });
});

describe('a bump', () => {
  /** Where a raft is stopped by rocks that are this far to its side. Null if it goes past them. */
  function findBumpAt(sideways: number): number | null {
    const race = createRace(0);
    const rocks = { kind: 'rocks', x: 0, distance: 200, freeSide: 1 } as const;
    Object.assign(race, { rows: [{ distance: 200, gap: 60, obstacles: [rocks] }], currents: [] });
    race.rafts = race.rafts.slice(0, 1);
    race.rafts[0].x = sideways;
    steerTo(race, sideways);
    startRace(race);

    while (race.rafts[0].distance < 260) {
      if (updateRace(race, FRAME_SECONDS).includes('bumped')) {
        return race.rafts[0].distance;
      }
    }

    return null;
  }

  const touchingDistance = OBSTACLE_SIZES.rocks.across + RAFT_SIZE.across;

  it('never happens while there is water in between, or when they only just touch', () => {
    for (const side of [-1, 1]) {
      expect(findBumpAt(side * (touchingDistance + 1))).toBeNull();
      expect(findBumpAt(side * (touchingDistance - BUMP_OVERLAP.across + 1))).toBeNull();
    }
  });

  it('happens to who really goes into it', () => {
    expect(findBumpAt(0)).toBeGreaterThan(200 - OBSTACLE_SIZES.rocks.along - RAFT_SIZE.along);
    expect(findBumpAt(touchingDistance - 12)).not.toBeNull();
  });
});

describe('a race', () => {
  it('waits for the player, and counts down for everyone', () => {
    const race = createRace(0);
    expect([updateRace(race, 5), race.phase]).toEqual([[], 'waiting']);

    startRace(race);
    const events = [updateRace(race, 0.1), updateRace(race, 0.7), updateRace(race, 0.7), updateRace(race, 0.7)].flat();

    expect(events).toEqual(['count', 'count', 'count', 'go']);
    expect(getCount(race)).toBe(0);
  });

  it('takes about half a minute', () => {
    const { seconds } = play(createRace(LEVELS.medium.ease), steerWell);

    expect(seconds).toBeGreaterThan(18);
    expect(seconds).toBeLessThan(32);
  });

  it('always ends, also for someone who never steers', () => {
    for (const level of LEVEL_NAMES) {
      const race = createRace(LEVELS[level].ease);
      const { events } = play(race, () => 0);

      expect(race.phase).toBe('finished');
      expect(events).toContain('bumped');
    }
  });

  it('gives a place to everyone, and is over after a while', () => {
    const race = createRace(LEVELS.easy.ease);
    play(race, steerWell);

    for (let i = 0; i < 60 * 30; i++) {
      updateRace(race, FRAME_SECONDS);
    }

    expect(new Set(race.finishers)).toEqual(new Set(race.rafts));
    expect(race.rafts.every(({ distance }) => distance >= COURSE_LENGTH)).toBe(true);
    expect(isOver(race)).toBe(true);
  });

  it('is faster with the currents', () => {
    const race = createRace(LEVELS.easy.ease);
    race.currents = [];
    const { seconds } = play(race, steerWell);
    const fastRace = createRace(LEVELS.easy.ease);
    fastRace.currents = fastRace.rows.map(({ gap, distance }) => ({ x: gap, distance }));

    expect(play(fastRace, steerWell).seconds).toBeLessThan(seconds - 1.5);
  });

  it('never lets the others push the player', () => {
    const race = createRace(0);
    Object.assign(race, { rows: [], currents: [] });
    race.rafts.forEach((raft) => Object.assign(raft, { x: 0, target: 0 }));
    startRace(race);

    for (let i = 0; i < 400; i++) {
      updateRace(race, FRAME_SECONDS);
    }

    expect(race.rafts[0].x).toBe(0);
    expect(race.rafts.slice(1).every(({ x }) => Math.abs(x) > RAFT_SIZE.across)).toBe(true);
  });
});

describe('the levels', () => {
  it('can all be won by someone who steers well', () => {
    for (const level of LEVEL_NAMES) {
      expect(getWinShare(level, () => steerWell, 20)).toBeGreaterThan(0.5);
    }
  });

  it('get harder, and beginners win often enough on easy', () => {
    const [easy, medium, hard] = LEVEL_NAMES.map((level) => getWinShare(level, () => createBeginner(0.25), 80));

    expect(easy).toBeGreaterThan(0.25);
    expect(easy).toBeGreaterThan(medium);
    expect(easy - hard).toBeGreaterThan(0.1);
  });

  it('are harder at very hard for someone who only misses a row now and then', () => {
    vi.spyOn(Math, 'random').mockImplementation(createRandom(1));
    const [hard, veryHard] = (['hard', 'veryHard'] as const).map((level) =>
      getWinShare(level, () => createBeginner(0.08), 200),
    );
    vi.restoreAllMocks();

    expect(veryHard).toBeLessThan(hard);
  });
});
