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
  build({ addBox }) {
    // Case and legs
    addBox(0.1, 0.08, 0, 0.46, 1.92, 32, PIANO_WOOD);
    addBox(0.08, 0.06, 32, 0.5, 1.94, 34, shadeColour(PIANO_WOOD, -0.2));
    addBox(0.46, 0.12, 13, 0.78, 1.88, 16, PIANO_WOOD);
    addBox(0.7, 0.14, 0, 0.76, 0.22, 13, PIANO_WOOD);
    addBox(0.7, 1.78, 0, 0.76, 1.86, 13, PIANO_WOOD);

    // Keys. Black ones are in groups of two and three.
    addBox(0.5, 0.18, 16, 0.76, 1.82, 17, '#fffdf6');

    for (const key of [0, 1, 3, 4, 5, 7, 8, 10, 11, 12]) {
      const start = 0.24 + key * 0.12;
      addBox(0.5, start, 17, 0.63, start + 0.06, 18, COLOURS.dark);
    }

    // Sheet music
    addBox(0.46, 0.72, 20, 0.49, 0.98, 28, '#fffdf6');
    addBox(0.46, 1.02, 20, 0.49, 1.28, 28, '#fffdf6');
  },
} satisfies SolidDefinition;
