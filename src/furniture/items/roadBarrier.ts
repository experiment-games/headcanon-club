import type { SolidDefinition } from '../definition';
import { DRAIN } from '../drainShape';

const LENGTH = 2;
const MIDDLE = 0.5;
const TOP = 14;
const STRIPES = 7;

/** Where the board starts and ends along the barrier, in tiles. */
const BOARD = { start: 0.12, end: LENGTH - 0.12 };

/** Where the trestles stand that hold the board. */
const TRESTLES = [0.34, LENGTH - 0.34];

const LEG = '#4a4766';
const RED = '#ee5a5a';
const WHITE = '#fffdf6';
const LAMP = '#ffc94d';

/**
 * A low barrier of road works: a board with red and white stripes on two trestles, with a lamp that glows. It doesn't
 * blink.
 */
export default {
  category: 'scenery',
  width: 1,
  depth: LENGTH,
  getLight: () => ({
    z: TOP + 3,
    position: [MIDDLE, TRESTLES[0]],
    radius: 26,
    colour: LAMP,
    intensity: 0.5,
    glowOnly: true,
  }),
  build(shapes) {
    const { startShape, addBox, turnParts } = shapes;

    for (const y of TRESTLES) {
      // The legs lean against each other at the top.
      for (const lean of [-1, 1]) {
        startShape();
        turnParts({ x: MIDDLE, y, z: TOP - 4 }, { forward: lean * 22 }, () =>
          addBox(MIDDLE - 0.03, y - 0.035, -1, MIDDLE + 0.03, y + 0.035, TOP - 4, LEG),
        );
      }

      startShape();
      addBox(MIDDLE - 0.1, y - 0.03, 3.5, MIDDLE + 0.1, y + 0.03, 5, LEG);
    }

    const stripe = (BOARD.end - BOARD.start) / STRIPES;
    startShape();

    for (let i = 0; i < STRIPES; i++) {
      const start = BOARD.start + i * stripe;
      addBox(MIDDLE - 0.04, start, TOP - 6, MIDDLE + 0.04, start + stripe, TOP, i % 2 ? WHITE : RED);
    }

    startShape();
    addBox(MIDDLE - 0.03, BOARD.start + 0.1, 5.5, MIDDLE + 0.03, BOARD.end - 0.1, 7, LEG);

    // The lamp, on a foot of iron
    startShape();
    addBox(MIDDLE - 0.05, TRESTLES[0] - 0.05, TOP, MIDDLE + 0.05, TRESTLES[0] + 0.05, TOP + 1, DRAIN.iron);
    startShape();
    addBox(MIDDLE - 0.07, TRESTLES[0] - 0.07, TOP + 1, MIDDLE + 0.07, TRESTLES[0] + 0.07, TOP + 5, LAMP, {
      isGlowing: true,
      chamfer: 0.03,
      bevel: 0.02,
    });
  },
} satisfies SolidDefinition;
