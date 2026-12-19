import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const PIANO_WOOD = '#6b3a2a';

export default {
  name: 'Piano',
  category: 'fun',
  searchWords: 'music keyboard',
  unlockPrice: 40,
  width: 1,
  depth: 2,
  build({ startShape, addBox, addMark }) {
    // Case and lid
    startShape();
    addBox(0.1, 0.08, 0, 0.46, 1.92, 32, PIANO_WOOD);
    startShape();
    addBox(0.44, 0.2, 2, 0.48, 1.8, 11, shadeColour(PIANO_WOOD, 0.12));
    startShape();
    addBox(0.07, 0.05, 32, 0.51, 1.95, 35, shadeColour(PIANO_WOOD, 0.08), { bevel: 0.025 });

    // Legs and the bed of the keys
    for (const y of [0.13, 1.77]) {
      startShape();
      addBox(0.68, y, 0, 0.78, y + 0.1, 13, PIANO_WOOD, { taper: -0.01 });
    }

    startShape();
    addBox(0.44, 0.1, 13, 0.8, 1.9, 16, PIANO_WOOD);

    // Keys. Black ones are in groups of two and three.
    startShape();
    addBox(0.5, 0.18, 16, 0.78, 1.82, 17, '#fffdf6');

    for (const key of [0, 1, 3, 4, 5, 7, 8, 10, 11, 12]) {
      const start = 0.24 + key * 0.12;
      addBox(0.5, start, 17, 0.64, start + 0.06, 18, COLOURS.dark);
    }

    for (const y of [0.1, 1.82]) {
      startShape();
      addBox(0.46, y, 16, 0.8, y + 0.08, 19, PIANO_WOOD, { bevel: 0.015 });
    }

    // Sheet music
    startShape();
    addBox(0.46, 0.7, 19, 0.52, 1.3, 20, COLOURS.mustard);

    for (const y of [0.72, 1.01]) {
      startShape();
      addBox(0.46, y, 20, 0.49, y + 0.27, 28, '#fffdf6');

      for (const z of [22.5, 24.5, 26.5]) {
        addMark({ x: 0.49, y: y + 0.135, z }, 3, 1, COLOURS.metal);
      }
    }
  },
} satisfies SolidDefinition;
