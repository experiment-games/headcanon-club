import type { Furniture, Vector } from '../types';

/** The spool of wire of the player. */
export const spool = {
  isOut: false,
  /** Whether the player picks both ends one after the other, instead of pulling a wire from one to the other. */
  isPicking: false,
  /** Where the wire starts that the player is making. */
  from: null as Furniture | null,
  /** Where the other end is, in low-resolution pixels on the screen. Null while it isn't being pulled. */
  end: null as Vector | null,
  /** The piece that it would go to. */
  target: null as Furniture | null,
  /** Whether the player knows how it works. */
  hasConnected: false,
};
