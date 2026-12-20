import { texts } from '../languages/texts';
import type { MagicShape } from './shapes';

export interface Spell {
  name: string;
  shape: MagicShape;
  /** The colour of its sparks. */
  colour: string;
  /** The sound goes from the first pitch to the second when it starts, and back when it ends. */
  pitches: [low: number, high: number];
  /** Whether there are as many sparks when it wears off as when it starts, because a piece changes all at once. */
  endsWithSparks?: true;
}

/** What the wand can do. */
export const SPELLS = {
  float: { name: texts.spells.float, shape: 'wave', colour: '#4fd1b8', pitches: [330, 880] },
  wake: { name: texts.spells.wake, shape: 'bolt', colour: '#ffc94d', pitches: [220, 520] },
  glow: { name: texts.spells.glow, shape: 'circle', colour: '#ffb45c', pitches: [520, 1040] },
  change: { name: texts.spells.change, shape: 'spiral', colour: '#f08bb8', pitches: [180, 990], endsWithSparks: true },
} satisfies Record<string, Spell>;

export type SpellId = keyof typeof SPELLS;

export const SPELL_IDS = Object.keys(SPELLS) as SpellId[];

export function findSpell(shape: MagicShape | null): SpellId | null {
  return SPELL_IDS.find((id) => SPELLS[id].shape === shape) ?? null;
}
