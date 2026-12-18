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
  build({ addBox }) {
    const head = shadeColour(TEDDY, 0.1);

    // Legs and feet
    for (const y of [0.16, 0.6]) {
      addBox(0.6, y, 0, 0.9, y + 0.24, 7, TEDDY);
      addBox(0.9, y + 0.05, 1, 0.92, y + 0.19, 6, TEDDY_LIGHT);
    }

    // Body, arms and bow tie
    addBox(0.22, 0.24, 0, 0.6, 0.76, 15, TEDDY);
    addBox(0.6, 0.41, 2, 0.63, 0.59, 11, TEDDY_LIGHT);
    addBox(0.36, 0.1, 6, 0.6, 0.24, 13, shadeColour(TEDDY, -0.08));
    addBox(0.36, 0.76, 6, 0.6, 0.9, 13, shadeColour(TEDDY, -0.08));
    addBox(0.6, 0.36, 12, 0.66, 0.64, 15, '#e0433d');

    // Head, wider than the body
    addBox(0.18, 0.16, 15, 0.64, 0.84, 29, head);
    addBox(0.64, 0.36, 16, 0.74, 0.64, 22, TEDDY_LIGHT);
    addBox(0.74, 0.43, 19, 0.77, 0.57, 22, COLOURS.dark);
    addBox(0.64, 0.26, 23, 0.66, 0.35, 26, COLOURS.dark);
    addBox(0.64, 0.65, 23, 0.66, 0.74, 26, COLOURS.dark);

    for (const y of [0.1, 0.66]) {
      addBox(0.34, y, 29, 0.46, y + 0.24, 34, head);
      addBox(0.46, y + 0.06, 29, 0.48, y + 0.18, 33, TEDDY_LIGHT);
    }
  },
} satisfies SolidDefinition;
