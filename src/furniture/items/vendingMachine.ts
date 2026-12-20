import { NEON } from '../cityShape';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const BOTTLES = ['#ee6a5b', '#4fd1b8', '#ffc94d', '#7b6cf6', '#6cc873', '#f08bb8'];

export default {
  name: 'Drinks machine',
  category: 'scenery',
  searchWords: 'vending soda juice',
  width: 1,
  depth: 1,
  getLight: () => ({ z: 24, radius: 54, colour: NEON.cyan, intensity: 0.7 }),
  build({ startShape, addBox, addMark }) {
    startShape();
    addBox(0.14, 0.1, 0, 0.8, 0.9, 3, COLOURS.dark);
    startShape();
    addBox(0.14, 0.08, 3, 0.8, 0.92, 45, '#4a63c9', { bevel: 0.03 });

    // Window with three rows of bottles
    startShape();
    addBox(0.8, 0.14, 17, 0.82, 0.66, 41, '#dff7ff', { isGlowing: true });

    for (let i = 0; i < 9; i++) {
      const bottle = { x: 0.82, y: 0.24 + (i % 3) * 0.16, z: 22 + Math.floor(i / 3) * 8 };
      addMark(bottle, 2, 5, BOTTLES[(i * 5) % BOTTLES.length]);
      addMark({ ...bottle, z: bottle.z + 3 }, 1, 1, '#fffdf6');
    }

    startShape();
    addBox(0.8, 0.2, 5, 0.82, 0.62, 12, COLOURS.dark);
    startShape();
    addBox(0.8, 0.72, 22, 0.83, 0.86, 34, '#34324f');
    addMark({ x: 0.83, y: 0.79, z: 31 }, 2, 2, NEON.lime);
    addMark({ x: 0.83, y: 0.79, z: 26 }, 1, 3, COLOURS.mustard);
    startShape();
    addBox(0.8, 0.1, 42, 0.83, 0.9, 44, NEON.pink, { isGlowing: true });
  },
} satisfies SolidDefinition;
