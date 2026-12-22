import { mixColours } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';
import { addBricks, addMoss, DRAIN, type WallPart } from '../drainShape';

/** Where the pillar is on its spots, in tiles, and how high it can be seen, in pixels. */
const NEAR = 0.48;
const FAR = 1.52;
const MIDDLE = 1;
const HEIGHT = 150;

/** The dark around the storm drains. */
const DARK = '#141230';

/** How thick the bricks are on the core of the pillar, in tiles. */
const SKIN = 0.06;

/** How high the little lamps on the pillar are, in pixels. */
const LAMP_HEIGHT = 26;

/** Little light reaches the pillar, and less the higher it gets, until nothing is left of it at its top. */
function getDarkness(z: number): number {
  return Math.min(1, 0.25 + (0.75 * Math.max(0, z - 12)) / (HEIGHT - 50));
}

const SHARED = { start: NEAR, end: FAR, top: HEIGHT, bottom: 8, getDarkness };

/** Bricks on all four sides of the pillar, so that it is a whole column from every side. */
const SIDES: WallPart[] = [
  { ...SHARED, back: FAR - SKIN, front: FAR },
  { ...SHARED, back: FAR - SKIN, front: FAR, isAlongX: true },
  { ...SHARED, back: NEAR, front: NEAR + SKIN },
  { ...SHARED, back: NEAR, front: NEAR + SKIN, isAlongX: true },
];

/**
 * A pillar of bricks that stands in the water of the storm drains and holds up the street. It is so high that its top
 * is lost in the dark. A little lamp burns on every side of it.
 */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 2,
  depth: 2,
  height: HEIGHT,
  build(shapes) {
    const { startShape, addBox } = shapes;
    const stone = mixColours(DRAIN.stone, DARK, 0.2);
    SIDES.forEach((side, i) => addBricks(shapes, side, 51 + i));

    // The core between the bricks, which shows at the top where the pillar goes up into the dark
    startShape();
    addBox(NEAR + SKIN, NEAR + SKIN, 8, FAR - SKIN, FAR - SKIN, HEIGHT, mixColours(DRAIN.darkBrick, DARK, 0.7));

    // The foot of stone, which is wet and mossy
    startShape();
    addBox(NEAR - 0.14, NEAR - 0.14, 0, FAR + 0.14, FAR + 0.14, 5, stone);
    addBox(NEAR - 0.08, NEAR - 0.08, 5, FAR + 0.08, FAR + 0.08, 8, stone, { bevel: 0.03 });
    const foot = { back: NEAR, front: FAR + 0.14, start: NEAR - 0.14, end: FAR + 0.14, top: 0 };
    addMoss(shapes, foot, 6, 0.8);
    addMoss(shapes, { ...foot, isAlongX: true }, 9, 0.8);

    for (const [x, y] of [
      [FAR, MIDDLE],
      [MIDDLE, FAR],
      [NEAR, MIDDLE],
      [MIDDLE, NEAR],
    ]) {
      const reachX = x === MIDDLE ? 0.07 : 0.05;
      const reachY = y === MIDDLE ? 0.07 : 0.05;
      startShape();
      addBox(x - reachX, y - reachY, LAMP_HEIGHT - 1, x + reachX, y + reachY, LAMP_HEIGHT + 3, DRAIN.cyan, {
        isGlowing: true,
      });
      startShape();
      addBox(
        x - reachX - 0.02,
        y - reachY - 0.02,
        LAMP_HEIGHT + 3,
        x + reachX + 0.02,
        y + reachY + 0.02,
        LAMP_HEIGHT + 4.5,
        DRAIN.iron,
      );
    }
  },
} satisfies SolidDefinition;
