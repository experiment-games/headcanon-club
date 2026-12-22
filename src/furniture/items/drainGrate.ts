import type { SolidDefinition } from '../definition';
import { DRAIN } from '../drainShape';

const LENGTH = 3;
const MIDDLE = 0.5;
const TOP = 30;
const BAR_COUNT = 9;

/** Where the posts are along the grate, in tiles from its start. */
const POSTS = [0.14, LENGTH - 0.14];

const RED_LAMP = '#ff6b5a';

/**
 * A grate of thick iron bars across a way through the storm drains, between two iron posts. A red lamp on top of it
 * shows that the way is closed. It doesn't blink.
 */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: LENGTH,
  getLight: () => ({
    z: TOP + 4,
    position: [MIDDLE, LENGTH / 2],
    radius: 34,
    colour: RED_LAMP,
    intensity: 0.4,
    glowOnly: true,
  }),
  build(shapes) {
    const { startShape, addBox, addBall, addMark } = shapes;

    for (const y of POSTS) {
      startShape();
      addBox(MIDDLE - 0.16, y - 0.14, 0, MIDDLE + 0.16, y + 0.14, 3, DRAIN.iron, { chamfer: 0.04 });
      addBox(MIDDLE - 0.11, y - 0.1, 3, MIDDLE + 0.11, y + 0.1, TOP + 2, DRAIN.iron, { chamfer: 0.03 });
      startShape();
      addBox(MIDDLE - 0.14, y - 0.13, TOP + 2, MIDDLE + 0.14, y + 0.13, TOP + 4.5, DRAIN.lightIron, {
        chamfer: 0.04,
        bevel: 0.04,
      });
      addMark({ x: MIDDLE + 0.11, y, z: 10 }, 1, 1, DRAIN.lightIron);
      addMark({ x: MIDDLE + 0.11, y, z: 22 }, 1, 1, DRAIN.lightIron);
    }

    const [start, end] = [POSTS[0] + 0.11, POSTS[1] - 0.11];

    for (let i = 0; i < BAR_COUNT; i++) {
      const y = start + ((i + 0.5) * (end - start)) / BAR_COUNT;
      startShape();
      addBox(MIDDLE - 0.035, y - 0.035, 0, MIDDLE + 0.035, y + 0.035, TOP - 1, DRAIN.lightIron);
      // A point on top of every bar
      addBox(MIDDLE - 0.035, y - 0.035, TOP - 1, MIDDLE + 0.035, y + 0.035, TOP + 2, DRAIN.lightIron, { taper: 0.03 });
    }

    // The beams that hold the bars, with a rivet at each
    for (const z of [5, TOP - 7]) {
      startShape();
      addBox(MIDDLE - 0.055, start, z, MIDDLE + 0.055, end, z + 3.5, DRAIN.iron);

      for (let i = 0; i < BAR_COUNT; i++) {
        const y = start + ((i + 0.5) * (end - start)) / BAR_COUNT;
        addMark({ x: MIDDLE + 0.055, y, z: z + 2 }, 1, 1, DRAIN.lightIron);
      }
    }

    // A lamp in the middle, which shows from afar that the way is closed
    startShape();
    addBox(MIDDLE - 0.07, LENGTH / 2 - 0.1, TOP - 3.5, MIDDLE + 0.07, LENGTH / 2 + 0.1, TOP + 1, DRAIN.iron);
    startShape();
    addBall({ x: MIDDLE, y: LENGTH / 2, z: TOP + 3.5 }, { x: 0.085, y: 0.085, z: 3 }, RED_LAMP);
    addMark({ x: MIDDLE + 0.06, y: LENGTH / 2 - 0.03, z: TOP + 5 }, 1, 1, '#ffd9d2');
  },
} satisfies SolidDefinition;
