import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { HOOP_RING } from '../hoopShape';
import { addRing } from '../ringShape';

const BOARD = '#fffdf6';
const FRAME = '#e4503f';

export default {
  name: 'Basketball hoop',
  category: 'sport',
  searchWords: 'basket ball net game',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addBox, addCylinder, addGlass } = shapes;

    // Heavy base
    startShape();
    addBox(0.06, 0.2, 0, 0.46, 0.8, 5, COLOURS.navy, { chamfer: 0.05, bevel: 0.04 });
    startShape();
    addBox(0.12, 0.28, 5, 0.38, 0.72, 7, shadeColour(COLOURS.navy, 0.16), { chamfer: 0.04, bevel: 0.03 });

    // Pole, with padding around the lower half
    startShape();
    addCylinder(0.24, 0.5, 0.05, 7, 50, COLOURS.metal);
    startShape();
    addBox(0.15, 0.41, 7, 0.33, 0.59, 26, COLOURS.teal, { chamfer: 0.04, bevel: 0.03 });
    startShape();
    addBox(0.24, 0.46, 45, 0.44, 0.54, 49, COLOURS.metal);

    // Board, with a square to aim at
    startShape();
    addBox(0.42, 0.04, 39, 0.48, 0.96, 60, FRAME);
    addBox(0.48, 0.09, 41, 0.49, 0.91, 58, BOARD);
    startShape();
    addBox(0.49, 0.32, 44, 0.5, 0.68, 54, FRAME);
    addBox(0.5, 0.39, 46, 0.505, 0.61, 52, BOARD);

    // Ring and net
    startShape();
    addBox(0.5, 0.45, 41, 0.56, 0.55, 43, FRAME);
    addRing(
      shapes,
      { ...HOOP_RING, z: HOOP_RING.z - 1 },
      { radius: 0.22, thickness: 0.05, height: 2, segments: 12 },
      FRAME,
    );
    startShape();
    addGlass(0.6, 0.38, 32, 0.84, 0.62, 41, '#f4f6ff', 0.5, { chamfer: 0.07, taper: -0.06 });
  },
} satisfies SolidDefinition;
