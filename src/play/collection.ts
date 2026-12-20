import { type Garment, WARDROBE } from '../clothing/wardrobe';
import { isUnlocked, pickUp } from '../unlocks';
import { clock } from '../world/state';
import type { Activity } from './activity';
import { play } from './playState';

// Some activities have clothing to collect. The player picks what to go for, and every few finished tasks earn it. All
// levels count the same, and nothing is random, so that everyone can get everything.

type Source = Pick<Activity, 'id'>;

/** How many finished tasks earn a piece of clothing. */
export const TASKS_PER_GARMENT = 3;

export const collection = {
  /** What the player just got, and when. Null if there was nothing yet. */
  found: null as { garment: Garment; at: number } | null,
};

/** Everything that an activity has, also what the player has already. */
export function listCollection({ id }: Source): Garment[] {
  return Object.values(WARDROBE).filter(({ collectedWith }) => collectedWith === id);
}

/** What the player goes for now: what they picked, or else the first one that they don't have. */
export function findGoal(activity: Source): Garment | null {
  const left = listCollection(activity).filter((garment) => !isUnlocked(garment));
  const picked = play.collecting[activity.id]?.goal;

  return left.find(({ id }) => id === picked) ?? left.at(0) ?? null;
}

/** How many tasks are done for the next piece. */
export function getProgress({ id }: Source): number {
  return play.collecting[id]?.done ?? 0;
}

/** Picks something else to go for. What is done already counts for that. */
export function pickGoal(activity: Source, garment: Garment): void {
  if (!isUnlocked(garment)) {
    play.collecting[activity.id] = { goal: garment.id, done: getProgress(activity) };
  }
}

/** Counts a finished task, and gives the player what they went for if that was the last one. */
export function countTowardsGoal(activity: Source): void {
  const goal = findGoal(activity);

  if (!goal) {
    return;
  }

  const done = getProgress(activity) + 1;

  if (done < TASKS_PER_GARMENT) {
    play.collecting[activity.id] = { goal: goal.id, done };

    return;
  }

  delete play.collecting[activity.id];
  pickUp(goal);
  collection.found = { garment: goal, at: clock.now };
}
