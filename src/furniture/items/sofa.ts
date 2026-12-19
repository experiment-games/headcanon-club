import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addSofa } from '../sofaShape';

export default {
  name: 'Sofa',
  category: 'seats',
  searchWords: 'couch bench seat chair',
  width: 1,
  depth: 2,
  seats: [
    [0, 0],
    [0, 1],
  ],
  seatHeight: 11,
  build(shapes) {
    addSofa(shapes, 2, COLOURS.coral);
  },
} satisfies SolidDefinition;
