import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

/** The robes on the stand: where they hang, and their colours. */
const ROBES = [
  { y: 0.42, colour: COLOURS.navy, trim: '#ffc94d' },
  { y: 1, colour: '#e2559a', trim: '#fffdf6' },
  { y: 1.58, colour: '#1f5c57', trim: '#ff7a6b' },
];

const BAR_HEIGHT = 38;

export default {
  name: 'Robe stand',
  category: 'scenery',
  width: 1,
  depth: 2,
  givesGarment: 'robe',
  build({ startShape, addBox, addCylinder, addBall }) {
    for (const y of [0.1, 1.9]) {
      startShape();
      addBox(0.22, y - 0.05, 0, 0.78, y + 0.05, 2, COLOURS.darkWood);
      addCylinder(0.5, y, 0.04, 2, BAR_HEIGHT + 2, COLOURS.wood);
      addBall({ x: 0.5, y, z: BAR_HEIGHT + 4 }, { x: 0.08, y: 0.08, z: 2 }, COLOURS.mustard);
    }

    startShape();
    addBox(0.47, 0.1, BAR_HEIGHT, 0.53, 1.9, BAR_HEIGHT + 2, COLOURS.wood);

    for (const { y, colour, trim } of ROBES) {
      // Sleeves
      for (const side of [-1, 1]) {
        startShape();
        addBox(0.43, y + side * 0.2 - 0.06, 18, 0.57, y + side * 0.2 + 0.06, BAR_HEIGHT - 3, colour, { chamfer: 0.03 });
        addBox(0.42, y + side * 0.2 - 0.065, 17, 0.58, y + side * 0.2 + 0.065, 19, trim);
      }

      startShape();
      addBox(0.38, y - 0.22, 7, 0.64, y + 0.22, BAR_HEIGHT - 1, colour, { chamfer: 0.05, taper: [0.05, 0.08] });
      addBox(0.37, y - 0.225, 6, 0.65, y + 0.225, 9, trim, { chamfer: 0.05 });
      addBox(0.5, y - 0.03, 8, 0.65, y + 0.03, BAR_HEIGHT - 2, trim, { taper: [0.05, 0] });
      addBox(0.42, y - 0.1, BAR_HEIGHT - 3, 0.6, y + 0.1, BAR_HEIGHT - 1, trim);
    }
  },
} satisfies SolidDefinition;
