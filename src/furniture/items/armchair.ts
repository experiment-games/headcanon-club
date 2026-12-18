import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Armchair',
  category: 'seats',
  searchWords: 'comfy seat',
  width: 1,
  depth: 1,
  seats: [[0, 0]],
  seatHeight: 11,
  build({ addBox }) {
    const fabric = COLOURS.mustard;
    addBox(0.08, 0.08, 0, 0.92, 0.92, 8, shadeColour(fabric, -0.15));
    addBox(0.3, 0.24, 8, 0.92, 0.76, 11, shadeColour(fabric, 0.12));
    addBox(0.08, 0.08, 8, 0.3, 0.92, 25, fabric, 'back');
    addBox(0.3, 0.08, 8, 0.92, 0.24, 15, fabric, 'leftArm');
    addBox(0.3, 0.76, 8, 0.92, 0.92, 15, fabric, 'rightArm');
  },
} satisfies SolidDefinition;
