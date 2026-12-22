import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';
import { DRAIN } from '../drainShape';
import {
  addLostBoot,
  addLostButton,
  addLostDuck,
  addLostKey,
  addLostMarble,
  addLostMitten,
  addLostSock,
} from '../lostThingShape';

/** Where the rack is across its spot and along it, in tiles, and how high it is. */
const BACK = 0.06;
const FRONT = 0.56;
const START = 0.06;
const END = 0.94;
const TOP = 39;

/** How high each shelf lies, at its top. */
const SHELVES = [3, 15, 27];

const NEON = '#5ef2ff';

/**
 * A rack with everything on it that the blobs of the storm drains gave back: a rubber duck, a marble, a mitten, a
 * button, a sock and a key, with a pair of rain boots on top. A tube of neon along its top glows.
 */
export default {
  category: 'decoration',
  foundAt: 'activity',
  collectedWith: 'gloopTunnels',
  width: 1,
  depth: 1,
  getLight: () => ({ z: TOP, position: [FRONT, 0.5], radius: 30, colour: NEON, intensity: 0.4, glowOnly: true }),
  build(shapes) {
    const { startShape, addBox, addMark } = shapes;
    const board = shadeColour(DRAIN.stone, 0.1);
    const rivet = shadeColour(DRAIN.lightIron, 0.45);

    // The back and the sides are iron
    startShape();
    addBox(BACK, START, 0, BACK + 0.05, END, TOP, DRAIN.iron);

    for (const [y, outside] of [
      [START, START],
      [END - 0.07, END],
    ]) {
      startShape();
      addBox(BACK + 0.02, y, 0, FRONT, y + 0.07, TOP, DRAIN.lightIron);

      // Rivets hold the sides together
      for (const z of [4, TOP - 4]) {
        for (const x of [BACK + 0.12, FRONT - 0.08]) {
          addMark({ x, y: outside, z }, 1, 1, rivet);
        }
      }
    }

    for (const z of SHELVES) {
      startShape();
      addBox(BACK + 0.05, START + 0.07, z - 2, FRONT - 0.02, END - 0.07, z, board);
    }

    startShape();
    addBox(BACK - 0.02, START - 0.03, TOP, FRONT + 0.03, END + 0.03, TOP + 2.5, DRAIN.lightIron, { bevel: 0.03 });
    startShape();
    addBox(FRONT + 0.03, START + 0.04, TOP + 0.4, FRONT + 0.06, END - 0.04, TOP + 1.8, NEON, { isGlowing: true });

    addLostSock(shapes, { x: FRONT - 0.02, y: 0.34, z: SHELVES[0] + 8 });
    addLostKey(shapes, { x: BACK + 0.05, y: 0.66, z: SHELVES[0] + 10 });

    addLostMitten(shapes, { x: 0.32, y: 0.32, z: SHELVES[1] });
    addLostButton(shapes, { x: 0.3, y: 0.68, z: SHELVES[1] });

    addLostDuck(shapes, { x: 0.3, y: 0.3, z: SHELVES[2] });
    addLostMarble(shapes, { x: 0.36, y: 0.66, z: SHELVES[2] });

    for (const y of [0.34, 0.62]) {
      addLostBoot(shapes, { x: 0.24, y, z: TOP + 2.5 });
    }
  },
} satisfies SolidDefinition;
