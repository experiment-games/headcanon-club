import type { Activity } from './activity';

export interface PlaySave {
  /** How often each activity was completed, by id. */
  done: Record<string, number>;
}

export const play = {
  /** What the player is doing now, if anything. */
  activity: null as Activity | null,
  /** Tasks completed since starting this activity. More of them makes it busier. */
  doneThisTime: 0,
  /** Tasks ever completed, per activity. */
  doneCounts: {} as Record<string, number>,
};

/** It starts with one wish at a time, and gets busier as the player fulfils more of them. */
const MAXIMUM_WISHES = 4;
const DONE_PER_EXTRA_WISH = 4;

/** An activity explains itself until the player has completed this many tasks. */
const TUTORIAL_TASKS = 2;

export function isPlaying(): boolean {
  return play.activity !== null;
}

export function getDoneCount({ id }: Activity): number {
  return play.doneCounts[id] ?? 0;
}

export function isNewTo(activity: Activity): boolean {
  return getDoneCount(activity) < TUTORIAL_TASKS;
}

/** How many customers, or anything else, can want something at the same time. */
export function getWishLimit(): number {
  return Math.min(MAXIMUM_WISHES, 1 + Math.floor(play.doneThisTime / DONE_PER_EXTRA_WISH));
}

export function createPlaySave(): PlaySave {
  return { done: { ...play.doneCounts } };
}

/** Restores the counts. Anything unusable counts as zero. */
export function restorePlay(saved: PlaySave | undefined): void {
  const isCount = (count: unknown) => Number.isSafeInteger(count) && Number(count) > 0;
  play.activity = null;
  play.doneThisTime = 0;
  play.doneCounts = Object.fromEntries(Object.entries(saved?.done ?? {}).filter(([, count]) => isCount(count)));
}
