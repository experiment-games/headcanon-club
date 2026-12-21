import type { Activity } from './activity';
import type { Level } from './level';

/** How many coins a finished task gives at a level. Help makes no difference. */
export function countCoins({ coinsPerLevel }: Activity, level: Level): number {
  return coinsPerLevel?.[level] ?? 1;
}
