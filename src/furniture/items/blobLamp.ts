import { mixColours, shadeColour } from '../../drawing/colour';
import { getNightVariant } from '../buildingShape';
import type { SolidDefinition } from '../definition';
import { DRAIN } from '../drainShape';
import { addCurl, addLump, addLumpFace, JELLY, JELLY_OPACITY, type Lump, PUDDLE_OPACITY } from '../jellyShape';

const MIDDLE = 0.5;

/** How high the dish is that the blob sits in, on top of a piece of pipe. */
const DISH_TOP = 15;

const BULB = '#ffe066';
const UNLIT_BULB = '#dbe7ee';

/** How far the curl of the blob leans to the side in every frame, as a share of its radius. */
const SWAY = [0.2, 0.32, 0.2, 0.08];

/**
 * A blob that swallowed a light bulb, in a dish on a piece of pipe from the storm drains. By day it dozes. When it is
 * dark, the bulb glows through its jelly, and it is glad.
 */
export default {
  category: 'lights',
  foundAt: 'activity',
  collectedWith: 'gloopTunnels',
  width: 1,
  depth: 1,
  frameCount: SWAY.length,
  framesPerSecond: 1.6,
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) =>
    isDark ? { z: DISH_TOP + 9, radius: 78, colour: DRAIN.gloop, intensity: 0.95 } : null,
  build(shapes, isLit, frame) {
    const { startShape, addCylinder, addBall, addJelly, addMark } = shapes;
    const colour = isLit ? mixColours(JELLY.green, '#fffdf6', 0.12) : JELLY.green;
    const blob: Lump = { foot: { x: MIDDLE, y: MIDDLE, z: DISH_TOP }, radius: 0.4, height: 14, colour };
    const light = shadeColour(DRAIN.lightIron, 0.3);

    startShape();
    addCylinder(MIDDLE, MIDDLE, 0.32, 0, 2, DRAIN.iron, { bevel: 0.04 });
    startShape();
    addCylinder(MIDDLE, MIDDLE, 0.17, 2, DISH_TOP - 4, DRAIN.lightIron);
    startShape();
    addCylinder(MIDDLE, MIDDLE, 0.21, 5, 7, DRAIN.iron);
    startShape();
    addCylinder(MIDDLE, MIDDLE, 0.24, DISH_TOP - 4, DISH_TOP - 1, DRAIN.iron, { taper: -0.18 });
    startShape();
    addCylinder(MIDDLE, MIDDLE, 0.46, DISH_TOP - 1.4, DISH_TOP, DRAIN.lightIron);

    for (const side of [-0.3, 0, 0.3]) {
      addMark({ x: MIDDLE + 0.46 - Math.abs(side) * 0.4, y: MIDDLE + side, z: DISH_TOP - 0.7 }, 1, 1, light);
    }

    startShape();
    addCylinder(MIDDLE, MIDDLE, 0.4, DISH_TOP, DISH_TOP + 0.3, DRAIN.stone);

    // The bulb in its belly
    startShape();
    addCylinder(MIDDLE, MIDDLE, 0.06, DISH_TOP, DISH_TOP + 2.5, light);
    startShape();
    addBall({ x: MIDDLE, y: MIDDLE, z: DISH_TOP + 6 }, { x: 0.12, y: 0.12, z: 4 }, isLit ? BULB : UNLIT_BULB);

    if (isLit) {
      addCylinder(MIDDLE, MIDDLE, 0.085, DISH_TOP + 3.4, DISH_TOP + 8.6, BULB, { isGlowing: true });
    }

    // The jelly slumps over the rim of the dish
    startShape();
    addJelly({ x: MIDDLE, y: MIDDLE, z: DISH_TOP }, { x: 0.47, y: 0.47, z: 2.2 }, colour, PUDDLE_OPACITY, {
      minZ: DISH_TOP - 1,
    });
    addJelly(
      { x: MIDDLE + 0.4, y: MIDDLE - 0.16, z: DISH_TOP - 1.5 },
      { x: 0.07, y: 0.07, z: 3 },
      colour,
      JELLY_OPACITY,
    );

    startShape();
    addLump(shapes, blob);
    addCurl(shapes, blob, SWAY[frame]);
    addLumpFace(shapes, blob, Boolean(isLit));
  },
} satisfies SolidDefinition;
