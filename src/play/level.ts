import type { IconName } from '../drawing/icons';
import { texts } from '../languages/texts';

// How hard work, sport and games are. The player picks a level, and it stays the way it is: nothing gets easier
// without the player knowing.

export const LEVELS = {
  easy: { name: texts.levels.easy, icon: 'levelEasy', ease: 3 },
  medium: { name: texts.levels.medium, icon: 'levelMedium', ease: 1.5 },
  hard: { name: texts.levels.hard, icon: 'levelHard', ease: 0 },
} satisfies Record<string, { name: string; icon: IconName; ease: number }>;

export type Level = keyof typeof LEVELS;

export const LEVEL_NAMES = Object.keys(LEVELS) as Level[];

/** How much easier help makes a level. It is less than a whole level, and still makes a difference on the easiest one. */
const HELP_EASE = 1;

/** The easiest level with help. */
export const MAXIMUM_EASE = LEVELS.easy.ease + HELP_EASE;

/** A number at the hardest and at the easiest. Without one for medium, it changes evenly in between. */
export interface EaseRange {
  hard: number;
  medium?: number;
  easy: number;
}

export function getEase(level: Level, hasHelp: boolean): number {
  return LEVELS[level].ease + (hasHelp ? HELP_EASE : 0);
}

export function pickByEase({ hard, medium, easy }: EaseRange, ease: number): number {
  const mediumEase = LEVELS.medium.ease;

  if (medium === undefined) {
    return hard + (easy - hard) * (ease / MAXIMUM_EASE);
  }

  return ease < mediumEase
    ? hard + (medium - hard) * (ease / mediumEase)
    : medium + (easy - medium) * ((ease - mediumEase) / (MAXIMUM_EASE - mediumEase));
}
