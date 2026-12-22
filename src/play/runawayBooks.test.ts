import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IconName } from '../drawing/icons';
import { type MagicShape, SHAPES } from '../magic/shapes';
import { createRandom } from '../random';
import { getCoins, restoreWallet } from '../unlocks';
import { furnishPublicRooms } from '../world/publicRooms';
import { goToRoom } from '../world/rooms';
import { castleHall, grounds, room } from '../world/state';
import { toggleHelp } from './challenge';
import { type Level, LEVEL_NAMES } from './level';
import { play, restorePlay } from './playState';
import { startActivity, stopActivity } from './runActivity';
import { RUNAWAY_BOOKS } from './runawayBooks';
import { runFor, runUntil } from './simulate';

const SHAPE_IDS = Object.keys(SHAPES) as MagicShape[];

/** The shapes of every book in the air. */
function listRows(): IconName[][] {
  return RUNAWAY_BOOKS.listFlyingProps!()
    .map(({ icons = [] }) => icons)
    .filter(({ length }) => length);
}

function draw(icon: IconName): boolean {
  return RUNAWAY_BOOKS.drawShape!(SHAPE_IDS.find((shape) => SHAPES[shape].icon === icon)!);
}

/** How long the first book takes to get away if nobody does anything. */
function measureFlight(): number {
  const { mistakeCount } = play;
  let seconds = 0;
  runUntil(() => listRows().length > 0);

  while (play.mistakeCount === mistakeCount && seconds < 100) {
    runFor(0.5);
    seconds += 0.5;
  }

  return seconds;
}

beforeEach(() => {
  goToRoom(grounds);
  stopActivity();
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  goToRoom(castleHall);
  startActivity(RUNAWAY_BOOKS);
});

afterEach(() => vi.restoreAllMocks());

describe('runaway books', () => {
  it('go back to the shelf for a coin once all of their shapes are drawn', () => {
    runUntil(() => listRows().length > 0);
    const [row] = listRows();
    row.forEach((icon) => expect(draw(icon)).toBe(true));

    expect(getCoins()).toBe(1);
    expect(listRows()).toEqual([]);
    runFor(1);
    expect(RUNAWAY_BOOKS.listFlyingProps!()).toEqual([]);
  });

  it('only listen to their first shape, and other ones are no mistake', () => {
    runUntil(() => listRows().length > 0);
    const [[first]] = listRows();
    const others = SHAPE_IDS.filter((shape) => SHAPES[shape].icon !== first);

    expect(others.some((shape) => RUNAWAY_BOOKS.drawShape!(shape))).toBe(false);
    expect(RUNAWAY_BOOKS.drawShape!(null)).toBe(false);
    expect(play.mistakeCount).toBe(0);
  });

  it('all listen to the same shape at once', () => {
    runUntil(() => listRows().length > 2);

    for (let i = 0; i < 20 && listRows().length; i++) {
      const [[first]] = listRows();
      const waiting = listRows().filter(([icon]) => icon === first);
      const left = listRows().flat().length;
      draw(first);

      expect(listRows().flat()).toHaveLength(left - waiting.length);
    }

    expect(listRows()).toEqual([]);
  });

  it('get away through the door, which is a mistake but costs nothing', () => {
    const { length } = room.furniture;
    measureFlight();

    expect(play.mistakeCount).toBe(1);
    expect(getCoins()).toBe(0);
    expect(room.furniture).toHaveLength(length);
  });

  it('are followed one at a time, until the player picks another one', () => {
    runUntil(() => listRows().length > 1);
    const [first, second] = RUNAWAY_BOOKS.listFlyingProps!();

    expect(RUNAWAY_BOOKS.getMainSight!()).toMatchObject({ x: first.x, y: first.y });
    expect(RUNAWAY_BOOKS.clickFlyingProp!(second.id!)).toBe(true);
    expect(RUNAWAY_BOOKS.getMainSight!()).toMatchObject({ x: second.x, y: second.y });
  });

  it('are followed from the one that was sent back to the one that is closest to the door', () => {
    // Other books can have the same shapes, and these don't.
    vi.spyOn(Math, 'random').mockImplementation(createRandom(1));
    runUntil(() => listRows().length > 2);
    const [first, second] = RUNAWAY_BOOKS.listFlyingProps!();
    RUNAWAY_BOOKS.clickFlyingProp!(second.id!);
    second.icons!.forEach(draw);
    const [closest] = RUNAWAY_BOOKS.listFlyingProps!().filter(({ icons = [] }) => icons.length);

    expect(closest.id).toBe(first.id);
    expect(RUNAWAY_BOOKS.getMainSight!()).toMatchObject({ x: closest.x, y: closest.y });
  });

  it.each(LEVEL_NAMES)('only have shapes of the level %s', (level) => {
    stopActivity();
    startActivity(RUNAWAY_BOOKS, level);
    runFor(25);
    const icons: IconName[] = RUNAWAY_BOOKS.listShapes!().map((shape) => SHAPES[shape].icon);

    expect(listRows().length).toBeGreaterThan(1);
    expect(
      listRows()
        .flat()
        .every((icon) => icons.includes(icon)),
    ).toBe(true);
  });

  it('are faster and have more shapes at a harder level, and are slower with help', () => {
    const measure = (level: Level, hasHelp = false) => {
      stopActivity();
      startActivity(RUNAWAY_BOOKS, level);

      if (hasHelp) {
        toggleHelp();
      }

      runUntil(() => listRows().length > 0);

      return { shapeCount: listRows()[0].length, seconds: measureFlight() };
    };

    const [easy, medium, hard, veryHard] = LEVEL_NAMES.map((level) => measure(level));

    expect(veryHard.seconds).toBeLessThan(hard.seconds);
    expect(hard.seconds).toBeLessThan(medium.seconds);
    expect(medium.seconds).toBeLessThan(easy.seconds);
    expect(hard.shapeCount).toBeGreaterThan(easy.shapeCount);
    expect(veryHard.shapeCount).toBeGreaterThan(hard.shapeCount);
    expect(measure('hard', true).seconds).toBeGreaterThan(hard.seconds);
  });
});
