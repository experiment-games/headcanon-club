import { COLOURS } from '../../drawing/palette';
import { addCounter } from '../counterShape';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Coffee machine',
  category: 'work',
  searchWords: 'cafe espresso drink',
  width: 1,
  depth: 1,
  isCounter: true,
  build({ addBox }) {
    addCounter(addBox);

    // Machine, with its controls on the side of the bartender
    addBox(0.14, 0.16, 18, 0.5, 0.84, 34, '#c8453c');
    addBox(0.5, 0.16, 28, 0.64, 0.84, 34, '#c8453c');
    addBox(0.12, 0.14, 34, 0.66, 0.86, 36, COLOURS.metal);
    addBox(0.5, 0.2, 18, 0.66, 0.8, 19, COLOURS.dark);

    // Spouts and cups
    addBox(0.55, 0.3, 25, 0.61, 0.36, 28, COLOURS.dark);
    addBox(0.55, 0.62, 25, 0.61, 0.68, 28, COLOURS.dark);
    addBox(0.53, 0.27, 19, 0.63, 0.39, 22, COLOURS.cream);
    addBox(0.53, 0.59, 19, 0.63, 0.71, 22, COLOURS.cream);
  },
} satisfies SolidDefinition;
