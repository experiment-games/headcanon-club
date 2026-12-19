import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Gym bench',
  category: 'sport',
  searchWords: 'seat sofa chair changing',
  width: 1,
  depth: 2,
  seats: [
    [0, 0],
    [0, 1],
  ],
  seatHeight: 11,
  build({ startShape, addBox }) {
    // Metal legs with a bar between them
    for (const y of [0.2, 1.68]) {
      startShape();
      addBox(0.22, y, 0, 0.82, y + 0.12, 2, COLOURS.navy);
      addBox(0.28, y + 0.01, 2, 0.38, y + 0.11, 9, COLOURS.navy);
      addBox(0.66, y + 0.01, 2, 0.76, y + 0.11, 9, COLOURS.navy);
    }

    startShape();
    addBox(0.48, 0.3, 4, 0.56, 1.7, 6, COLOURS.metal);

    // Three planks
    for (const x of [0.16, 0.41, 0.66]) {
      startShape();
      addBox(x, 0.06, 9, x + 0.22, 1.94, 11, x === 0.41 ? shadeColour(COLOURS.wood, 0.1) : COLOURS.wood, {
        bevel: 0.015,
      });
    }
  },
} satisfies SolidDefinition;
