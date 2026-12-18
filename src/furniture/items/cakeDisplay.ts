import { COLOURS } from '../../drawing/palette';
import { addCounter } from '../counterShape';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Cake display',
  category: 'work',
  searchWords: 'cafe food',
  width: 1,
  depth: 1,
  isCounter: true,
  build({ addBox, addGlass }) {
    addCounter(addBox);
    addBox(0.14, 0.12, 18, 0.74, 0.88, 19, COLOURS.cream);

    // Cakes
    addBox(0.28, 0.2, 19, 0.56, 0.48, 22, '#8a5230');
    addBox(0.28, 0.2, 22, 0.56, 0.48, 24, '#f7c6d9');
    addBox(0.4, 0.32, 24, 0.45, 0.37, 26, '#e0433d');
    addBox(0.28, 0.56, 19, 0.56, 0.8, 22, COLOURS.mustard);
    addBox(0.28, 0.56, 22, 0.56, 0.8, 23, COLOURS.cream);

    addGlass(0.14, 0.12, 19, 0.74, 0.88, 28, {
      top: 'rgba(230,248,255,.35)',
      left: 'rgba(200,236,250,.3)',
      right: 'rgba(170,214,236,.3)',
    });
  },
} satisfies SolidDefinition;
