import type { Activity } from './activity';
import { getEase, type Level } from './level';
import { play, type Row } from './playState';

// What all sport and games share: a level that the player picks, help that is offered but never forced on anyone, and a
// personal best that only the player sees.

/** Help is offered after this many mistakes without a finished task in between. */
const MISTAKES_BEFORE_HELP = 3;

/** Whether the player picks a level for this. Work and helping are the same for everyone. */
export function isChallenge({ group }: Activity): boolean {
  return group === 'sport' || group === 'game';
}

function getRowKey({ id }: Activity, level: Level): string {
  return `${id}.${level}`;
}

/** The most tasks in a row without a mistake, at one level. */
export function getBest(activity: Activity, level: Level): number {
  return play.rows[getRowKey(activity, level)]?.best ?? 0;
}

/** Changes the row of the current level. What happens with help doesn't count, for better or worse. */
function changeRow(change: (row: Row) => Row): void {
  const { activity, level, hasHelp, rows } = play;

  if (activity && isChallenge(activity) && !hasHelp) {
    const key = getRowKey(activity, level);
    rows[key] = change(rows[key] ?? { current: 0, best: 0 });
  }
}

export function countSuccess(): void {
  play.mistakeCount = 0;
  changeRow(({ current, best }) => ({ current: current + 1, best: Math.max(best, current + 1) }));
}

/** Every sport and game calls this when something goes wrong for the player, such as a miss or a lost race. */
export function countMistake(): void {
  play.mistakeCount++;
  play.isHelpOffered ||= play.mistakeCount >= MISTAKES_BEFORE_HELP;
  changeRow(({ best }) => ({ current: 0, best }));
}

/** Turns help on or off. Only the player does this. */
export function toggleHelp(): void {
  play.hasHelp = !play.hasHelp;
}

/** How easy the current game is, for pickByEase(). */
export function getCurrentEase(): number {
  return getEase(play.level, play.hasHelp);
}
