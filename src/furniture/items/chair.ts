import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addLegs } from '../legShape';

export default {
  name: 'Chair',
  category: 'seats',
  searchWords: 'seat',
  width: 1,
  depth: 1,
  seats: [[0, 0]],
  seatHeight: 12,
  build(shapes) {
    const { startShape, addBox } = shapes;
    addLegs(
      shapes,
      { minX: 0.16, minY: 0.16, maxX: 0.84, maxY: 0.84 },
      { height: 9, thickness: 0.11, colour: COLOURS.darkWood },
    );

    // Seat
    startShape();
    addBox(0.13, 0.13, 8, 0.87, 0.87, 10, COLOURS.wood, { chamfer: 0.03 });
    startShape();
    addBox(0.2, 0.16, 10, 0.85, 0.84, 12, COLOURS.teal, { chamfer: 0.05, bevel: 0.03 });

    // Posts and slats of the back
    for (const y of [0.14, 0.75]) {
      startShape('back');
      addBox(0.13, y, 10, 0.23, y + 0.11, 28, COLOURS.wood, { bevel: 0.015 });
    }

    for (const z of [15, 22]) {
      startShape('back');
      addBox(0.14, 0.25, z, 0.21, 0.75, z + 4, COLOURS.wood);
    }
  },
} satisfies SolidDefinition;
