import { noteDeed } from '../quests/deeds';
import { saveGame } from '../save';
import { playBlip } from '../sound';
import { earnCoin } from '../unlocks';
import { player } from '../world/characters';
import { countSuccess } from './challenge';
import { countTowardsGoal } from './collection';
import { showEffect } from './effects';
import { play } from './playState';

/** Gives the one coin that the player gets for a finished task, or for a step of a quest. */
export function giveCoin(): void {
  earnCoin();
  showEffect(player, 'coin');
  playBlip(880, 0.12);
  saveGame();
}

/** Rewards the player. Every activity calls this for each task, so that all of them earn the same. */
export function completeTask(): void {
  const { activity } = play;

  if (!activity) {
    return;
  }

  play.doneThisTime++;
  play.doneCounts[activity.id] = (play.doneCounts[activity.id] ?? 0) + 1;
  countSuccess();
  countTowardsGoal(activity);
  noteDeed({ kind: 'task', activityId: activity.id });
  giveCoin();
}
