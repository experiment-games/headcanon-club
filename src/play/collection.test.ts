import { beforeEach, describe, expect, it } from 'vitest';
import { isGarment, WARDROBE } from '../clothing/wardrobe';
import { CATALOGUE, isScenery } from '../furniture/catalogue';
import { getCoins, isUnlocked, restoreWallet } from '../unlocks';
import { furnishPublicRooms } from '../world/publicRooms';
import { ACTIVITIES } from './activityList';
import {
  collection,
  countTowardsGoal,
  findGoal,
  getProgress,
  getStepsPerGoal,
  listCollection,
  pickGoal,
  TASKS_PER_PIECE,
} from './collection';
import { GLOOP_TUNNELS } from './gloopTunnels/gloopTunnels';
import { createPlaySave, restorePlay } from './playState';
import { ROOFTOP_RUN } from './rooftopRun/rooftopRun';
import { SCRAPYARD_RUN } from './scrapyardRun/scrapyardRun';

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
    repeat(TASKS_PER_PIECE - 1, () => countTowardsGoal(ROOFTOP_RUN));
    expect([getProgress(ROOFTOP_RUN), collection.found]).toEqual([TASKS_PER_PIECE - 1, null]);
    countTowardsGoal(ROOFTOP_RUN);
    expect(collection.found).toMatchObject({ item: garments[0] });
    expect([isUnlocked(garments[0]), getProgress(ROOFTOP_RUN), getCoins()]).toEqual([true, 0, 0]);

    repeat(TASKS_PER_PIECE * garments.length, () => countTowardsGoal(ROOFTOP_RUN));
    expect(garments.every(isUnlocked)).toBe(true);
    expect(findGoal(ROOFTOP_RUN)).toBeNull();
  });

  it('is what the player goes for, who can still change their mind', () => {
    const [first, , last] = listCollection(ROOFTOP_RUN);
    expect(findGoal(ROOFTOP_RUN)).toBe(first);
    countTowardsGoal(ROOFTOP_RUN);
    pickGoal(ROOFTOP_RUN, last);

    expect([findGoal(ROOFTOP_RUN), getProgress(ROOFTOP_RUN)]).toEqual([last, 1]);
    repeat(TASKS_PER_PIECE - 1, () => countTowardsGoal(ROOFTOP_RUN));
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

describe('furniture to collect', () => {
  const collected = Object.values(CATALOGUE).filter(({ collectedWith }) => collectedWith);

  it('belongs to an activity that exists, is found by playing it, and is for players', () => {
    const ids = ACTIVITIES.map(({ id }) => id);

    expect(collected.length).toBeGreaterThan(0);

    for (const item of collected) {
      expect(ids).toContain(item.collectedWith);
      expect(item.foundAt).toBe('activity');
      expect(item.unlockPrice).toBeUndefined();
      expect(isScenery(item)).toBe(false);
    }
  });

  it('can only be used once it is collected', () => {
    const [item] = collected;

    expect(isUnlocked(item)).toBe(false);
  });
});

describe('an activity that counts its own steps', () => {
  it('builds four pieces of furniture and four of clothing in the scrapyard', () => {
    const items = listCollection(SCRAPYARD_RUN);

    expect(items.filter((item) => !isGarment(item))).toHaveLength(4);
    expect(items.filter(isGarment)).toHaveLength(4);
  });

  it('gives back four pieces of furniture and four of clothing in the gloop tunnels, one for every slot', () => {
    const items = listCollection(GLOOP_TUNNELS);
    const garments = items.filter(isGarment);

    expect(items.filter((item) => !isGarment(item))).toHaveLength(4);
    expect(garments.map(({ slot }) => slot).toSorted()).toEqual(['extra', 'hat', 'shoes', 'top']);
    expect(getStepsPerGoal(GLOOP_TUNNELS)).toBeGreaterThan(TASKS_PER_PIECE);
  });

  it('keeps what the player goes for in the scrapyard apart from the gloop tunnels', () => {
    const [first] = listCollection(GLOOP_TUNNELS);
    countTowardsGoal(GLOOP_TUNNELS);

    expect([findGoal(GLOOP_TUNNELS), getProgress(GLOOP_TUNNELS), getProgress(SCRAPYARD_RUN)]).toEqual([first, 1, 0]);
  });

  it('earns a piece with as many steps as it asks for, and finished tasks are not steps', () => {
    const steps = getStepsPerGoal(SCRAPYARD_RUN);
    const [first, second] = listCollection(SCRAPYARD_RUN);

    expect(steps).toBeGreaterThan(TASKS_PER_PIECE);
    repeat(steps - 1, () => countTowardsGoal(SCRAPYARD_RUN));
    expect([getProgress(SCRAPYARD_RUN), collection.found, isUnlocked(first)]).toEqual([steps - 1, null, false]);

    countTowardsGoal(SCRAPYARD_RUN);
    expect(collection.found).toMatchObject({ item: first });
    expect(isUnlocked(first)).toBe(true);
    expect(findGoal(SCRAPYARD_RUN)).toBe(second);
  });

  it('keeps what a save from before furniture could be collected was going for', () => {
    const [garment] = listCollection(ROOFTOP_RUN);
    restorePlay({ ...createPlaySave(), collecting: { rooftopRun: { goal: garment.id, done: 2 } } });

    expect(findGoal(ROOFTOP_RUN)).toBe(garment);
    expect(getProgress(ROOFTOP_RUN)).toBe(2);
    expect(getProgress(SCRAPYARD_RUN)).toBe(0);
  });
});
