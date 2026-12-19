import type { Activity } from './activity';
import { ACTIVITIES } from './activityList';
import { putEverythingDown, updateCarrying } from './carrying';
import { removeAllEffects, removeOldEffects } from './effects';
import { play } from './playState';

export function stopActivity(): void {
  const { activity } = play;
  play.activity = null;
  putEverythingDown();
  activity?.stop();
}

/** Stops without leaving anything behind, because the player is going to another room. */
export function leaveActivity(): void {
  stopActivity();
  ACTIVITIES.forEach((activity) => activity.clear?.());
  removeAllEffects();
}

/** Starts an activity in the current room. */
export function startActivity(activity: Activity): void {
  if (play.activity === activity) {
    return;
  }

  stopActivity();
  play.activity = activity;
  play.doneThisTime = 0;
  activity.prepareRoom?.();
  activity.start();
}

export function updateActivities(seconds: number): void {
  ACTIVITIES.forEach((activity) => activity.update?.(seconds));
  updateCarrying(seconds);
  removeOldEffects();
}
