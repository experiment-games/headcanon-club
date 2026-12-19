import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { Vector } from '../../types';
import type { SolidDefinition } from '../definition';

/** Small flowers around the middle of a pot. */
const BLOSSOMS: Vector[] = [
  [0, 0],
  [0.1, 0.02],
  [-0.09, 0.05],
  [0.02, 0.1],
  [0.03, -0.1],
];

/** Where the thorns of the cactus are: y in tiles and height in pixels. */
const THORNS: Vector[] = [
  [0.28, 22],
  [0.4, 19],
  [0.3, 15],
  [0.39, 25],
];

const CACTUS = '#5fae6b';

const FLOWER_POTS = [
  { x: 0.36, y: 0.74, height: 6, colour: COLOURS.pot, flower: '#f08bb8' },
  { x: 0.74, y: 0.46, height: 5, colour: COLOURS.mustard, flower: '#fffdf6' },
];

export default {
  name: 'Flower pots',
  category: 'garden',
  searchWords: 'plant cactus geranium',
  width: 1,
  depth: 1,
  build({ startShape, addCylinder, addBall, addMark }) {
    // Tall cactus with a flower, at the back
    startShape();
    addCylinder(0.3, 0.34, 0.15, 0, 8, COLOURS.teal, { taper: -0.04 });
    startShape();
    addCylinder(0.3, 0.34, 0.16, 8, 9, '#e8cf9c');
    startShape();
    addBall({ x: 0.3, y: 0.34, z: 18 }, { x: 0.12, y: 0.12, z: 10 }, CACTUS, { minZ: 9 }, { squareness: 2.6 });

    for (const [y, z] of THORNS) {
      addMark({ x: 0.4, y, z }, 1, 1, '#e9f7df');
    }

    startShape();
    addBall({ x: 0.44, y: 0.42, z: 18 }, { x: 0.07, y: 0.07, z: 3.4 }, CACTUS);
    startShape();
    addBall({ x: 0.3, y: 0.34, z: 28.5 }, { x: 0.075, y: 0.075, z: 1.8 }, '#f2637e');

    for (const { x, y, height, colour, flower } of FLOWER_POTS) {
      startShape();
      addCylinder(x, y, 0.12, 0, height, colour, { taper: -0.035 });
      startShape();
      addCylinder(x, y, 0.17, height, height + 1.5, shadeColour(colour, 0.12));
      startShape();
      addBall({ x, y, z: height + 3 }, { x: 0.19, y: 0.19, z: 4.4 }, COLOURS.leaf, { minZ: height + 1.5 });

      BLOSSOMS.forEach(([stepX, stepY], i) => {
        const z = height + 7.5 - Math.hypot(stepX, stepY) * 16;
        startShape();
        addBall(
          { x: x + stepX, y: y + stepY, z },
          { x: 0.055, y: 0.055, z: 1.5 },
          i % 2 ? shadeColour(flower, -0.06) : flower,
        );
      });
    }
  },
} satisfies SolidDefinition;
