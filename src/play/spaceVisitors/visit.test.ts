import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRandom } from '../../random';
import { getEase, MAXIMUM_EASE, MINIMUM_EASE } from '../level';
import {
  aimAt,
  createVisit,
  getVisitorPosition,
  isDizzy,
  press,
  ROCKET,
  ROCKET_Y,
  SCREEN,
  updateVisit,
  type Visit,
  type VisitEvent,
} from './visit';

const FRAME_SECONDS = 1 / 60;
const EASE = getEase('medium', false);

/** Runs until something happens, or until the time is over. Returns everything that did. */
function runFor(visit: Visit, seconds: number, onFrame = () => {}, stopAt?: VisitEvent): VisitEvent[] {
  const events: VisitEvent[] = [];

  for (let time = 0; time < seconds && !(stopAt && events.includes(stopAt)); time += FRAME_SECONDS) {
    onFrame();
    events.push(...updateVisit(visit, EASE, FRAME_SECONDS));
  }

  return events;
}

function startVisit(): Visit {
  const visit = createVisit();
  runFor(visit, 2);
  press(visit);

  return visit;
}

/** Follows the first visitor and keeps shooting. */
function shootAtVisitors(visit: Visit): void {
  if (visit.visitors.length) {
    aimAt(visit, getVisitorPosition(visit, visit.visitors[0]).x);
  }

  press(visit);
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockImplementation(createRandom(1));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the visitors', () => {
  it('wait for the player before they start to march', () => {
    const visit = createVisit();
    runFor(visit, 2);
    const fleet = { ...visit.fleet };

    expect(runFor(visit, 60)).toEqual([]);
    expect(visit.fleet).toEqual(fleet);
    expect(visit.blobs).toEqual([]);

    press(visit);
    runFor(visit, 1);
    expect(visit.fleet).not.toEqual(fleet);
  });

  it('come in fleets of the same size, one after another', () => {
    const visit = startVisit();
    const { length } = visit.visitors;

    for (let i = 1; i <= 6; i++) {
      expect(runFor(visit, 120, () => shootAtVisitors(visit), 'cleared')).toContain('cleared');
      runFor(visit, 1.5);
      expect(visit.fleetNumber).toBe(i);
      expect(visit.visitors).toHaveLength(length);
    }
  });

  it('stay on the screen, and go back up with as many as they were when they get down', () => {
    const visit = startVisit();
    visit.visitors = visit.visitors.slice(0, 4);

    const events = runFor(
      visit,
      600,
      () => {
        for (const visitor of visit.visitors) {
          const { x, y } = getVisitorPosition(visit, visitor);

          expect(Math.abs(x - SCREEN.width / 2)).toBeLessThan(SCREEN.width / 2);
          expect(y).toBeLessThan(ROCKET_Y);
        }
      },
      'landed',
    );
    expect(events).toContain('landed');

    const { y } = visit.fleet;
    runFor(visit, 2);
    expect(visit.fleet.y).toBeLessThan(y - 20);
    expect(visit.visitors).toHaveLength(4);
  });
});

describe('the rocket', () => {
  it('stays on the screen', () => {
    const visit = createVisit();

    for (const x of [-500, 500]) {
      aimAt(visit, x);
      runFor(visit, 2);
      expect(Math.abs(visit.rocketX - SCREEN.width / 2)).toBe((SCREEN.width - ROCKET.width) / 2);
    }
  });

  it('has only a few stars in the air', () => {
    const visit = startVisit();
    aimAt(visit, 0);
    runFor(visit, 3, () => {
      press(visit);
      expect(visit.shots.length).toBeLessThanOrEqual(3);
    });
  });

  it('is only dizzy for a moment after a hit, and safe until it has recovered', () => {
    const visit = startVisit();
    visit.shots = [];
    const dropOnRocket = () => visit.blobs.push({ x: visit.rocketX, y: ROCKET_Y });
    dropOnRocket();
    expect(updateVisit(visit, EASE, FRAME_SECONDS)).toEqual(['hit']);
    expect(isDizzy(visit)).toBe(true);

    const { length } = visit.visitors;
    press(visit);
    expect(visit.shots).toEqual([]);

    runFor(visit, 1);
    expect(isDizzy(visit)).toBe(false);
    dropOnRocket();
    expect(updateVisit(visit, EASE, FRAME_SECONDS)).toEqual([]);

    press(visit);
    expect(visit.shots).toHaveLength(1);
    expect(visit.visitors).toHaveLength(length);
  });

  it('has an easier time with more ease', () => {
    const countHits = (ease: number) => {
      const visit = startVisit();
      let hitCount = 0;

      for (let time = 0; time < 60; time += FRAME_SECONDS) {
        hitCount += updateVisit(visit, ease, FRAME_SECONDS).filter((event) => event === 'hit').length;
      }

      return hitCount;
    };

    expect(countHits(MAXIMUM_EASE)).toBeLessThan(countHits(0));
    expect(countHits(0)).toBeLessThan(countHits(MINIMUM_EASE));
  });
});
