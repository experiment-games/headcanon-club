import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addSofa } from '../sofaShape';

export default {
  name: 'Armchair',
  category: 'seats',
  searchWords: 'comfy seat',
  width: 1,
  depth: 1,
  seats: [[0, 0]],
  seatHeight: 11,
  build(shapes) {
    addSofa(shapes, 1, COLOURS.mustard);
  },
} satisfies SolidDefinition;
