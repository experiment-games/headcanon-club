import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Coffee table',
  category: 'tables',
  searchWords: 'low desk',
  width: 1,
  depth: 2,
  build({ addBox }) {
    addBox(0.2, 0.2, 0, 0.3, 0.3, 7, COLOURS.darkWood);
    addBox(0.7, 0.2, 0, 0.8, 0.3, 7, COLOURS.darkWood);
    addBox(0.2, 1.7, 0, 0.3, 1.8, 7, COLOURS.darkWood);
    addBox(0.7, 1.7, 0, 0.8, 1.8, 7, COLOURS.darkWood);
    addBox(0.14, 0.14, 7, 0.86, 1.86, 10, COLOURS.wood);
    addBox(0.3, 0.4, 10, 0.66, 0.9, 11, COLOURS.teal);
    addBox(0.42, 1.3, 10, 0.56, 1.44, 14, COLOURS.cream);
  },
} satisfies SolidDefinition;
