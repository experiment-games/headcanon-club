import type { Furniture, Vector } from '../types';
import type { SpellId } from './spells';

/** A line that was drawn with the wand, while it fades. */
export interface Trail {
  points: Vector[];
  /** The colour of what it became, or null if it was nothing. */
  colour: string | null;
  releasedAt: number;
}

export const wand = {
  isOut: false,
  /** The spell that the player picked, to cast it without drawing. */
  pickedSpell: null as SpellId | null,
  /** The line that is being drawn, in low-resolution pixels on the screen. Null while the player isn't drawing. */
  line: null as Vector[] | null,
  /** The piece that the spell would go to. */
  target: null as Furniture | null,
  trail: null as Trail | null,
  /** Whether the player knows how it works. */
  hasCast: false,
};
