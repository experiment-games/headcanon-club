import type { Furniture, Room } from '../types';
import { removeCharm } from '../magic/charms';
import { isActivityInClub } from '../themeChoices';
import { player } from '../world/characters';
import { landNow } from '../world/flying';
import { ownRooms, room } from '../world/state';
import type { Activity } from './activity';
import { ACTIVITIES } from './activityList';
import { putEverythingDown, updateCarrying } from './carrying';
import { removeAllEffects, removeOldEffects } from './effects';
import type { Level } from './level';
import { play } from './playState';

export function stopActivity(): void {
  const { activity } = play;
  play.activity = null;
  putEverythingDown();
  activity?.stop();
}

/** Leaves nothing behind, because the player is going to another room. Most activities stop then. */
export function leaveActivity(newRoom: Room): void {
  const { activity } = play;

  if (!activity?.isEverywhere && !activity?.ownsRoom?.(newRoom)) {
    stopActivity();

    // The player already goes somewhere else.
    play.trip = null;
  }

  ACTIVITIES.forEach((activity) => activity.clear?.());
  removeAllEffects();
}

/** Starts an activity in the current room, or starts it again at another level. */
export function startActivity(activity: Activity, level: Level = 'medium'): void {
  if (play.activity === activity && play.level === level) {
    return;
  }

  stopActivity();
  landNow(player);
  removeCharm(player);
  Object.assign(play, { activity, level, doneThisTime: 0, mistakeCount: 0, isHelpOffered: false, hasHelp: false });
  activity.prepareRoom?.();
  activity.start();
}

/** Whether the current room has everything for an activity, or the activity adds it. */
export function canPlayHere(activity: Activity): boolean {
  const { id, home, isEverywhere, isForOwnRooms, hasFurnitureFor, prepareRoom } = activity;

  // A piece for it can still stand in a room of the player.
  if (!isActivityInClub(id)) {
    return false;
  }

  if (home === room || (isEverywhere && room.shape.isOutdoors)) {
    return true;
  }

  const isAllowed = isForOwnRooms === true && ownRooms.includes(room);

  return isAllowed && (prepareRoom !== undefined || hasFurnitureFor?.(room) === true);
}

/** The activity that a click on this piece starts. */
export function findActivityAt({ type }: Furniture): Activity | undefined {
  return ACTIVITIES.find((activity) => activity.startsAt === type && canPlayHere(activity));
}

export function updateActivities(seconds: number): void {
  ACTIVITIES.forEach((activity) => activity.update?.(seconds));
  updateCarrying(seconds);
  removeOldEffects();
}
