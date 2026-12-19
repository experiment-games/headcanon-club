import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Barrel seat',
  category: 'seats',
  searchWords: 'pirate ship stool chair wood',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  seats: [[0, 0]],
  seatHeight: 12,
  build({ startShape, addCylinder }) {
    startShape();
    addCylinder(0.5, 0.5, 0.29, 0, 5, COLOURS.wood, { taper: -0.05 });
    addCylinder(0.5, 0.5, 0.34, 5, 10, COLOURS.wood, { taper: 0.04 });

    for (const z of [1, 7]) {
      startShape();
      addCylinder(0.5, 0.5, 0.345, z, z + 1.5, COLOURS.metal);
    }

    startShape();
    addCylinder(0.5, 0.5, 0.32, 10, 12, COLOURS.teal, { bevel: 0.05 });
  },
} satisfies SolidDefinition;
