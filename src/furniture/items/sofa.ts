import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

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
  build({ addBox }) {
    const fabric = COLOURS.coral;
    addBox(0.08, 0.08, 0, 0.92, 1.92, 8, shadeColour(fabric, -0.18));
    addBox(0.3, 0.24, 8, 0.92, 0.98, 11, shadeColour(fabric, 0.1));
    addBox(0.3, 1.02, 8, 0.92, 1.76, 11, shadeColour(fabric, 0.1));
    addBox(0.08, 0.08, 8, 0.3, 1.92, 25, fabric, 'back');
    addBox(0.3, 0.08, 8, 0.92, 0.24, 15, fabric, 'leftArm');
    addBox(0.3, 1.76, 8, 0.92, 1.92, 15, fabric, 'rightArm');
  },
} satisfies SolidDefinition;
