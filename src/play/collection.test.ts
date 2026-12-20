import { beforeEach, describe, expect, it } from 'vitest';
import { WARDROBE } from '../clothing/wardrobe';
import { getCoins, isUnlocked, restoreWallet } from '../unlocks';
import { furnishPublicRooms } from '../world/publicRooms';
import { ACTIVITIES } from './activityList';
import {
  collection,
  countTowardsGoal,
  findGoal,
  getProgress,
  listCollection,
  pickGoal,
  TASKS_PER_GARMENT,
} from './collection';
import { createPlaySave, restorePlay } from './playState';
import { ROOFTOP_RUN } from './rooftopRun/rooftopRun';

const COLLECTED = Object.values(WARDROBE).filter(({ foundAt }) => foundAt === 'activity');

function repeat(count: number, act: () => void): void {
  for (let i = 0; i < count; i++) {
    act();
  }
}

beforeEach(() => {
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  collection.found = null;
});

describe('clothing to collect', () => {
  it('always belongs to an activity that exists, and never costs coins', () => {
    const ids = ACTIVITIES.map(({ id }) => id);

    expect(COLLECTED.length).toBeGreaterThan(0);
    expect(COLLECTED.filter(({ collectedWith }) => !ids.includes(collectedWith ?? ''))).toEqual([]);
    expect(COLLECTED.filter(({ unlockPrice }) => unlockPrice !== undefined)).toEqual([]);
    expect(Object.values(WARDROBE).filter(({ collectedWith }) => collectedWith)).toEqual(COLLECTED);
  });

  it('is earned with a few finished tasks, until the player has all of it', () => {
    const garments = listCollection(ROOFTOP_RUN);
    repeat(TASKS_PER_GARMENT - 1, () => countTowardsGoal(ROOFTOP_RUN));
    expect([getProgress(ROOFTOP_RUN), collection.found]).toEqual([TASKS_PER_GARMENT - 1, null]);
    countTowardsGoal(ROOFTOP_RUN);
    expect(collection.found).toMatchObject({ garment: garments[0] });
    expect([isUnlocked(garments[0]), getProgress(ROOFTOP_RUN), getCoins()]).toEqual([true, 0, 0]);

    repeat(TASKS_PER_GARMENT * garments.length, () => countTowardsGoal(ROOFTOP_RUN));
    expect(garments.every(isUnlocked)).toBe(true);
    expect(findGoal(ROOFTOP_RUN)).toBeNull();
  });

  it('is what the player goes for, who can still change their mind', () => {
    const [first, , last] = listCollection(ROOFTOP_RUN);
    expect(findGoal(ROOFTOP_RUN)).toBe(first);
    countTowardsGoal(ROOFTOP_RUN);
    pickGoal(ROOFTOP_RUN, last);

    expect([findGoal(ROOFTOP_RUN), getProgress(ROOFTOP_RUN)]).toEqual([last, 1]);
    repeat(TASKS_PER_GARMENT - 1, () => countTowardsGoal(ROOFTOP_RUN));
    expect([isUnlocked(last), isUnlocked(first)]).toEqual([true, false]);
  });

  it('goes on after the game was closed', () => {
    const [, second] = listCollection(ROOFTOP_RUN);
    pickGoal(ROOFTOP_RUN, second);
    countTowardsGoal(ROOFTOP_RUN);
    restorePlay(JSON.parse(JSON.stringify(createPlaySave())));

    expect([findGoal(ROOFTOP_RUN), getProgress(ROOFTOP_RUN)]).toEqual([second, 1]);
  });
});
