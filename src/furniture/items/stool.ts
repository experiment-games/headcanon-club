import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Stool',
  category: 'seats',
  searchWords: 'bar seat chair',
  width: 1,
  depth: 1,
  seats: [[0, 0]],
  seatHeight: 15,
  build({ addBox }) {
    addBox(0.3, 0.3, 0, 0.7, 0.7, 2, COLOURS.dark);
    addBox(0.44, 0.44, 2, 0.56, 0.56, 12, COLOURS.metal);
    addBox(0.24, 0.24, 12, 0.76, 0.76, 15, COLOURS.coral);
  },
} satisfies SolidDefinition;
