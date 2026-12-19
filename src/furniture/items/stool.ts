import { shadeColour } from '../../drawing/colour';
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
  build({ startShape, addCylinder }) {
    startShape();
    addCylinder(0.5, 0.5, 0.22, 0, 1, COLOURS.dark);
    startShape();
    addCylinder(0.5, 0.5, 0.05, 2, 11, COLOURS.metal);

    startShape();
    addCylinder(0.5, 0.5, 0.28, 11, 12, shadeColour(COLOURS.metal, -0.2));
    startShape();
    addCylinder(0.5, 0.5, 0.31, 12, 15, COLOURS.coral, { bevel: 0.05 });
  },
} satisfies SolidDefinition;
