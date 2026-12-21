import { isValidSong, type Song } from '../songParts';
import type { Destination } from '../types';
import type { Activity } from './activity';
import type { Level } from './level';

/** Finished tasks without a mistake in between. */
export interface Row {
  current: number;
  best: number;
}

/** The clothing that the player goes for in an activity. */
export interface Collecting {
  /** Key in the wardrobe. */
  goal: string;
  /** How many tasks they did for it. */
  done: number;
}

export interface PlaySave {
  /** How often each activity was completed, by id. */
  done: Record<string, number>;
  /** The rows of everything with levels, by id and level. A row goes on after a break, so that stopping costs nothing. */
  rows: Record<string, Row>;
  /** How many steps are done of every quest that was started, by id. */
  quests: Record<string, number>;
  collecting: Record<string, Collecting>;
  /** What the player made in the studio. Null for nothing yet. */
  song: Song | null;
}

export const play = {
  /** What the player is doing now, if anything. */
  activity: null as Activity | null,
  /** Tasks completed since starting this activity. More of them makes it busier. */
  doneThisTime: 0,
  /** Tasks ever completed, per activity. */
  doneCounts: {} as Record<string, number>,
  /** How hard it is. Helping doesn't look at this. */
  level: 'medium' as Level,
  /** Mistakes since the last finished task. */
  mistakeCount: 0,
  isHelpOffered: false,
  hasHelp: false,
  rows: {} as Record<string, Row>,
  /** Finished steps of every quest that was started. */
  quests: {} as Record<string, number>,
  /** What the player collects, by the id of the activity. */
  collecting: {} as Record<string, Collecting>,
  /** What the player made in the studio. */
  song: null as Song | null,
  /** Where an activity takes the player next. The screen shows the trip, and then this is null again. */
  trip: null as Destination | null,
};

/** It starts with one wish at a time, and gets busier as the player fulfils more of them. */
const MAXIMUM_WISHES = 4;
const DONE_PER_EXTRA_WISH = 4;

/** An activity explains itself until the player has completed this many tasks. */
const TUTORIAL_TASKS = 2;

export function isPlaying(): boolean {
  return play.activity !== null;
}

/** Whether the player sees a game from up close, over the room. */
export function isInCloseUp(): boolean {
  return Boolean(play.activity?.getCloseUp?.());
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
  return {
    done: { ...play.doneCounts },
    rows: { ...play.rows },
    quests: { ...play.quests },
    collecting: { ...play.collecting },
    song: play.song,
  };
}

function isCount(count: unknown): boolean {
  return Number.isSafeInteger(count) && Number(count) >= 0;
}

function keepCounts(counts: Record<string, number> | null | undefined): Record<string, number> {
  return Object.fromEntries(Object.entries(counts ?? {}).filter(([, count]) => isCount(count)));
}

/** Restores the counts and rows. Anything unusable counts as zero. */
export function restorePlay(saved: PlaySave | undefined): void {
  play.activity = null;
  play.doneThisTime = 0;
  play.doneCounts = keepCounts(saved?.done);
  play.quests = keepCounts(saved?.quests);
  play.song = isValidSong(saved?.song) ? saved.song : null;
  play.collecting = Object.fromEntries(
    Object.entries(saved?.collecting ?? {}).filter(([, collecting]) => isCount(collecting?.done)),
  );
  play.rows = Object.fromEntries(
    Object.entries(saved?.rows ?? {}).filter(([, row]) => isCount(row?.current) && isCount(row?.best)),
  );
}
