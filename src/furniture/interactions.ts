import { playBlip } from '../sound';
import type { Interaction } from './definition';

// Interactions that several items can share. One that belongs to a single item goes in the file of that item.

/** Switches between state 0 (off) and 1 (on). */
export const ON_OFF_SWITCH: Interaction = {
  use({ furniture }) {
    furniture.state = furniture.state ? 0 : 1;
    playBlip(furniture.state ? 880 : 440);
  },
};
