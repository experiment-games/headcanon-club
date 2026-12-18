import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Café table',
  category: 'tables',
  searchWords: 'cafe dining desk',
  width: 1,
  depth: 1,
  build({ addBox }) {
    addBox(0.3, 0.3, 0, 0.7, 0.7, 2, COLOURS.dark);
    addBox(0.43, 0.43, 2, 0.57, 0.57, 14, COLOURS.metal);
    addBox(0.08, 0.08, 14, 0.92, 0.92, 17, COLOURS.cream);
    addBox(0.38, 0.4, 17, 0.5, 0.52, 22, COLOURS.coral);
    addBox(0.56, 0.56, 17, 0.66, 0.66, 19, COLOURS.teal);
  },
} satisfies SolidDefinition;
