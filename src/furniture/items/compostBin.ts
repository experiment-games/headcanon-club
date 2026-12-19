import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const SOIL = '#4f3428';
const SLAT = '#a9824f';

export default {
  name: 'Compost bin',
  category: 'garden',
  searchWords: 'soil earth recycling',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addBall, addLeaf }) {
    startShape();
    addBox(0.16, 0.16, 0, 0.84, 0.84, 17, shadeColour(SOIL, -0.35));

    // Slats with gaps between them, which get lighter towards the top
    for (const [i, bottom] of [1, 7, 13].entries()) {
      startShape();
      addBox(0.1, 0.1, bottom, 0.9, 0.9, bottom + 4, shadeColour(SLAT, i * 0.06 - 0.06));
    }

    for (const x of [0.07, 0.83]) {
      for (const y of [0.07, 0.83]) {
        startShape();
        addBox(x, y, 0, x + 0.1, y + 0.1, 21, COLOURS.darkWood, { bevel: 0.02 });
      }
    }

    // A heap with peels and a sprout
    startShape();
    addBall({ x: 0.5, y: 0.5, z: 16 }, { x: 0.37, y: 0.37, z: 6.5 }, SOIL, { minZ: 17 });
    startShape();
    addBall({ x: 0.68, y: 0.42, z: 20 }, { x: 0.075, y: 0.075, z: 1.7 }, '#e4503f');
    startShape();
    addBox(0.3, 0.62, 19.5, 0.42, 0.72, 21, '#ffc94d', { chamfer: 0.03 });
    startShape();
    addBox(0.6, 0.66, 18.5, 0.7, 0.76, 20, '#fffdf6', { chamfer: 0.03 });
    startShape();
    addLeaf({ x: 0.46, y: 0.46, z: 22 }, { x: 0.3, y: 0.34, z: 27 }, 0.15, COLOURS.lightLeaf);
    addLeaf({ x: 0.46, y: 0.46, z: 22 }, { x: 0.6, y: 0.6, z: 27 }, 0.15, COLOURS.leaf);
  },
} satisfies SolidDefinition;
