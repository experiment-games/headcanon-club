import { texts } from './languages/texts';
import type { PropName } from './avatar/props';
import type { IconName } from './drawing/icons';

export interface Thing {
  name: string;
  icon: IconName;
  /** What it looks like in the hand of the player. Null for something that goes somewhere else. */
  prop: PropName | null;
}

/**
 * What players can pick up somewhere, and then use in many places. An item with `givesThing` is where to get one. The
 * ids are saved along with what is unlocked, so don't rename them, and don't use that of furniture or clothing.
 */
export const THINGS = {
  wand: { name: texts.things.wand, icon: 'wand', prop: 'wand' },
  broom: { name: texts.things.broom, icon: 'broom', prop: 'broom' },
  shovel: { name: texts.things.shovel, icon: 'shovel', prop: 'shovel' },
  spool: { name: texts.things.spool, icon: 'spool', prop: 'spool' },
  skates: { name: texts.things.skates, icon: 'skates', prop: null },
} satisfies Record<string, Thing>;

export type ThingId = keyof typeof THINGS;

export const THING_IDS = Object.keys(THINGS) as ThingId[];
