import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Chair',
  category: 'seats',
  searchWords: 'seat',
  width: 1,
  depth: 1,
  seats: [[0, 0]],
  seatHeight: 12,
  build({ addBox }) {
    addBox(0.18, 0.18, 0, 0.3, 0.3, 9, COLOURS.darkWood);
    addBox(0.7, 0.18, 0, 0.82, 0.3, 9, COLOURS.darkWood);
    addBox(0.18, 0.7, 0, 0.3, 0.82, 9, COLOURS.darkWood);
    addBox(0.7, 0.7, 0, 0.82, 0.82, 9, COLOURS.darkWood);
    addBox(0.14, 0.14, 9, 0.86, 0.86, 12, COLOURS.teal);
    addBox(0.14, 0.14, 12, 0.27, 0.86, 27, COLOURS.wood, 'back');
  },
} satisfies SolidDefinition;
