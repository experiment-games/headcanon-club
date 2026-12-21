import type { IconName } from '../drawing/icons';
import { texts } from '../languages/texts';

// How hard work, sport and games are. The player picks a level, and it stays the way it is: nothing gets easier
// without the player knowing.

export const LEVELS = {
  easy: { name: texts.levels.easy, icon: 'levelEasy', ease: 3 },
  medium: { name: texts.levels.medium, icon: 'levelMedium', ease: 1.5 },
  hard: { name: texts.levels.hard, icon: 'levelHard', ease: 0 },
  veryHard: { name: texts.levels.veryHard, icon: 'levelVeryHard', ease: -1.5 },
} satisfies Record<string, { name: string; icon: IconName; ease: number }>;

export type Level = keyof typeof LEVELS;

export const LEVEL_NAMES = Object.keys(LEVELS) as Level[];

/** How much easier help makes a level. It is less than a whole level, and still makes a difference on the easiest one. */
const HELP_EASE = 1;

/** The easiest level with help. */
export const MAXIMUM_EASE = LEVELS.easy.ease + HELP_EASE;

/** The hardest level without help. */
export const MINIMUM_EASE = LEVELS.veryHard.ease;

/**
 * A number at the levels very hard, hard and easy, which changes evenly in between. Without one for medium, it also
 * changes evenly between hard and easy. Very hard has its own number because carrying on past hard can make a level
 * that nobody can win.
 */
export interface EaseRange {
  veryHard: number;
  hard: number;
  medium?: number;
  easy: number;
}

export function getEase(level: Level, hasHelp: boolean): number {
  return LEVELS[level].ease + (hasHelp ? HELP_EASE : 0);
}

export function pickByEase({ veryHard, hard, medium, easy }: EaseRange, ease: number): number {
  const mediumEase = LEVELS.medium.ease;

  if (ease < LEVELS.hard.ease) {
    return hard + (veryHard - hard) * (ease / MINIMUM_EASE);
  }

  if (medium === undefined) {
    return hard + (easy - hard) * (ease / MAXIMUM_EASE);
  }

  return ease < mediumEase
    ? hard + (medium - hard) * (ease / mediumEase)
    : medium + (easy - medium) * ((ease - mediumEase) / (MAXIMUM_EASE - mediumEase));
}
