import type { SolidDefinition } from '../definition';
import { addBrickCorner, addLantern, COPING, getLampLight, PIER, PIER_RISE, WALL_TOPS } from '../drainShape';
import { JOINT_STATES } from '../joints';

const MIDDLE = (PIER.back + PIER.front) / 2;

/** How high the top of the pier is, in pixels. */
const TOP = WALL_TOPS.high + PIER_RISE + COPING;

/**
 * A high pier of bricks on a corner of the wall of the storm drains. Its state says on which sides the wall goes on, as
 * a sum of JOINT_ARMS. In the states after the first of those, a lantern stands on it.
 */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: 1,
  height: TOP + 13,
  stateCount: JOINT_STATES * 3,
  getLight: ({ state }) => (state >= JOINT_STATES ? getLampLight(TOP + 6, [MIDDLE, MIDDLE]) : null),
  build(shapes, variant) {
    addBrickCorner(shapes, variant % JOINT_STATES, WALL_TOPS.high, 71);

    if (variant >= JOINT_STATES) {
      addLantern(shapes, { x: MIDDLE, y: MIDDLE, z: TOP });
    }
  },
} satisfies SolidDefinition;
