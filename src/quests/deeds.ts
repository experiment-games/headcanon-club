import type { SpellId } from '../magic/spells';
import type { Furniture } from '../types';

// What the player just did, for quests to notice. Whoever notes a deed doesn't have to know about quests.

export type Deed =
  | { kind: 'task'; activityId: string }
  /** A spell on a piece went on, or off. */
  | { kind: 'spell'; spell: SpellId; furniture: Furniture; isOn: boolean }
  /** The player put a wire between two pieces. */
  | { kind: 'wire'; from: Furniture; to: Furniture }
  /** The player got a parrot to talk. */
  | { kind: 'parrot'; furniture: Furniture };

const deeds: Deed[] = [];

export function noteDeed(deed: Deed): void {
  deeds.push(deed);
}

/** Everything since the last time. */
export function takeDeeds(): Deed[] {
  return deeds.splice(0);
}
