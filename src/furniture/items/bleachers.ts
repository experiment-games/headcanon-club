import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const FRAME = '#7f88a8';
const SEAT_COLOURS = [COLOURS.coral, COLOURS.mustard, COLOURS.teal];

export default {
  name: 'Bleachers',
  category: 'sport',
  searchWords: 'grandstand seats bench audience watch stadium',
  unlockPrice: 25,
  width: 2,
  depth: 3,
  seats: [
    [1, 0],
    [1, 1],
    [1, 2],
  ],
  seatHeight: 11,
  build({ startShape, addBox }) {
    // Two steps
    startShape();
    addBox(1.06, 0.04, 0, 1.9, 2.96, 9, FRAME);
    startShape();
    addBox(0.1, 0.04, 0, 1.06, 2.96, 20, shadeColour(FRAME, 0.08));

    // Openings under the seats
    for (const y of [0.16, 1.14, 2.12]) {
      startShape();
      addBox(1.9, y, 1, 1.91, y + 0.72, 6, shadeColour(FRAME, -0.5));
    }

    // A seat for each place, and higher ones behind them
    SEAT_COLOURS.forEach((colour, i) => {
      startShape();
      addBox(1.26, i + 0.1, 9, 1.88, i + 0.9, 11, colour, { chamfer: 0.04, bevel: 0.025 });
      startShape();
      addBox(0.36, i + 0.1, 20, 0.98, i + 0.9, 22, SEAT_COLOURS[(i + 1) % SEAT_COLOURS.length], {
        chamfer: 0.04,
        bevel: 0.025,
      });
    });

    // Railing at the back
    for (const y of [0.06, 1.47, 2.88]) {
      startShape();
      addBox(0.1, y, 20, 0.16, y + 0.06, 33, COLOURS.navy);
    }

    startShape();
    addBox(0.09, 0.04, 31, 0.17, 2.96, 34, COLOURS.navy, { bevel: 0.015 });
  },
} satisfies SolidDefinition;
