import { noteDeed } from '../quests/deeds';
import { saveGame } from '../save';
import { playBlip } from '../sound';
import { earnCoin } from '../unlocks';
import { player } from '../world/characters';
import { countSuccess } from './challenge';
import { countCoins } from './coins';
import { countTowardsGoal } from './collection';
import { showEffect } from './effects';
import { play } from './playState';

/** Gives the coins that the player gets for a finished task, or the one for a step of a quest. */
export function giveCoins(count = 1): void {
  for (let i = 0; i < count; i++) {
    earnCoin();
  }

  showEffect(player, 'coin', count);
  playBlip(880, 0.12);
  saveGame();
}

/** Rewards the player. Every activity calls this for each task, so that all of them reward in the same way. */
export function completeTask(): void {
  const { activity } = play;

  if (!activity) {
    return;
  }

  play.doneThisTime++;
  play.doneCounts[activity.id] = (play.doneCounts[activity.id] ?? 0) + 1;
  countSuccess();

  if (!activity.stepsPerGoal) {
    countTowardsGoal(activity);
  }

  noteDeed({ kind: 'task', activityId: activity.id });
  giveCoins(countCoins(activity, play.level));
}
