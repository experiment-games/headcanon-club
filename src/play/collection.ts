import { WARDROBE } from '../clothing/wardrobe';
import { CATALOGUE } from '../furniture/catalogue';
import { isUnlocked, type Item, pickUp } from '../unlocks';
import { clock } from '../world/state';
import type { Activity } from './activity';
import { play } from './playState';

// Some activities have things to collect: clothing, and sometimes furniture. The player picks what to go for, and every
// few finished tasks earn it, or as many steps as the activity counts itself. All levels count the same, and nothing is
// random, so that everyone can get everything.

type Source = Pick<Activity, 'id' | 'stepsPerGoal'>;

/** How many finished tasks earn a piece, for an activity that doesn't count steps of its own. */
export const TASKS_PER_PIECE = 3;

export const collection = {
  /** What the player just got, and when. Null if there was nothing yet. */
  found: null as { item: Item; at: number } | null,
};

/** How many steps a piece takes in an activity. */
export function getStepsPerGoal({ stepsPerGoal }: Source): number {
  return stepsPerGoal ?? TASKS_PER_PIECE;
}

/** Everything that an activity has, also what the player has already: furniture first, then clothing. */
export function listCollection({ id }: Source): Item[] {
  const items: Item[] = [...Object.values(CATALOGUE), ...Object.values(WARDROBE)];

  return items.filter(({ collectedWith }) => collectedWith === id);
}

/** What the player goes for now: what they picked, or else the first one that they don't have. */
export function findGoal(activity: Source): Item | null {
  const left = listCollection(activity).filter((item) => !isUnlocked(item));
  const picked = play.collecting[activity.id]?.goal;

  return left.find(({ id }) => id === picked) ?? left.at(0) ?? null;
}

/** How many steps are done for the next piece. */
export function getProgress({ id }: Source): number {
  return play.collecting[id]?.done ?? 0;
}

/** Whether one more step would earn the piece that the player goes for. */
export function isOneStepAway(activity: Source): boolean {
  return findGoal(activity) !== null && getProgress(activity) + 1 >= getStepsPerGoal(activity);
}

/** Picks something else to go for. What is done already counts for that. */
export function pickGoal(activity: Source, item: Item): void {
  if (!isUnlocked(item)) {
    play.collecting[activity.id] = { goal: item.id, done: getProgress(activity) };
  }
}

/** Counts a step, and gives the player what they went for if that was the last one. */
export function countTowardsGoal(activity: Source): void {
  const goal = findGoal(activity);

  if (!goal) {
    return;
  }

  const done = getProgress(activity) + 1;

  if (done < getStepsPerGoal(activity)) {
    play.collecting[activity.id] = { goal: goal.id, done };

    return;
  }

  delete play.collecting[activity.id];
  pickUp(goal);
  collection.found = { item: goal, at: clock.now };
}
