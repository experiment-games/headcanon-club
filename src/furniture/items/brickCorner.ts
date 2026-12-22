import type { SolidDefinition } from '../definition';
import { addBrickCorner, WALL_TOPS } from '../drainShape';
import { JOINT_STATES } from '../joints';

/**
 * A low pier of bricks on a corner of the wall of the storm drains. Its state says on which sides the wall goes on, as
 * a sum of JOINT_ARMS.
 */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: 1,
  stateCount: JOINT_STATES,
  build(shapes, variant) {
    addBrickCorner(shapes, variant, WALL_TOPS.middle, 61);
  },
} satisfies SolidDefinition;
