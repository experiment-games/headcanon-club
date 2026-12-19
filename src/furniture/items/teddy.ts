import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const TEDDY = '#b27a45';
const TEDDY_LIGHT = '#e6bf8f';

export default {
  name: 'Giant teddy',
  category: 'fun',
  searchWords: 'bear toy plush',
  unlockPrice: 20,
  width: 1,
  depth: 1,
  build({ startShape, addBall, addMark }) {
    const head = shadeColour(TEDDY, 0.1);
    const soft = { squareness: 2.5 };

    // Body
    startShape();
    addBall({ x: 0.42, y: 0.5, z: 8 }, { x: 0.24, y: 0.29, z: 9.5 }, TEDDY, { minZ: 0 }, soft);
    startShape();
    addBall({ x: 0.57, y: 0.5, z: 7.5 }, { x: 0.12, y: 0.17, z: 6 }, TEDDY_LIGHT, { minZ: 0 });

    // Legs, with the pads of the feet at the front
    for (const y of [0.25, 0.75]) {
      startShape();
      addBall({ x: 0.72, y, z: 3.5 }, { x: 0.21, y: 0.14, z: 4 }, TEDDY, { minZ: 0 }, soft);
      addMark({ x: 0.92, y, z: 4 }, 3, 3, TEDDY_LIGHT);
    }

    for (const y of [0.17, 0.83]) {
      startShape();
      addBall({ x: 0.5, y, z: 10 }, { x: 0.13, y: 0.1, z: 5 }, shadeColour(TEDDY, -0.08));
    }

    // Ears
    for (const y of [0.22, 0.78]) {
      startShape();
      addBall({ x: 0.4, y, z: 30 }, { x: 0.09, y: 0.13, z: 4 }, head);
      addMark({ x: 0.48, y, z: 30.5 }, 2, 2, TEDDY_LIGHT);
    }

    // Head, wider than the body
    startShape();
    addBall({ x: 0.43, y: 0.5, z: 22.5 }, { x: 0.27, y: 0.35, z: 8 }, head, {}, soft);
    addMark({ x: 0.68, y: 0.35, z: 24 }, 2, 2, COLOURS.dark);
    addMark({ x: 0.68, y: 0.65, z: 24 }, 2, 2, COLOURS.dark);
    startShape();
    addBall({ x: 0.67, y: 0.5, z: 19.5 }, { x: 0.12, y: 0.15, z: 3.4 }, TEDDY_LIGHT);
    addMark({ x: 0.78, y: 0.5, z: 21 }, 3, 2, COLOURS.dark);

    // Bow tie
    for (const y of [0.41, 0.59]) {
      startShape();
      addBall({ x: 0.67, y, z: 14.5 }, { x: 0.05, y: 0.09, z: 2.4 }, '#e0433d');
    }
  },
} satisfies SolidDefinition;
