import type { SolidDefinition } from '../definition';
import { DRAIN, listArms } from '../drainShape';
import { JOINT_STATES } from '../joints';
import { addRailLamp, addRailPost, addRails, RAIL } from '../railShape';

/**
 * A post with a little lamp on a corner of the railing of the storm drains. Its state says on which sides the railing
 * goes on, as a sum of JOINT_ARMS.
 */
export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  stateCount: JOINT_STATES,
  getLight: () => ({ z: RAIL.top + 7, radius: 40, colour: DRAIN.cyan, intensity: 0.5 }),
  build(shapes, variant) {
    for (const arm of listArms(variant, null)) {
      addRails(shapes, arm);
    }

    addRailPost(shapes, RAIL.middle, 3);
    addRailLamp(shapes);
  },
} satisfies SolidDefinition;
