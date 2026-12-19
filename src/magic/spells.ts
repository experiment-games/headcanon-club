import type { MagicShape } from './shapes';

export interface Spell {
  name: string;
  shape: MagicShape;
  /** The colour of its sparks. */
  colour: string;
}

/** What the wand can do. A server would receive the id of a spell and never what was drawn, so don't rename them. */
export const SPELLS = {
  float: { name: 'Float', shape: 'wave', colour: '#4fd1b8' },
  wake: { name: 'Wake', shape: 'bolt', colour: '#ffc94d' },
} satisfies Record<string, Spell>;

export type SpellId = keyof typeof SPELLS;

export const SPELL_IDS = Object.keys(SPELLS) as SpellId[];

export function findSpell(shape: MagicShape | null): SpellId | null {
  return SPELL_IDS.find((id) => SPELLS[id].shape === shape) ?? null;
}
