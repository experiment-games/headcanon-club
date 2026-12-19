import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addLegs } from '../legShape';

const MAT = '#f08bb8';

/** Bottles of shampoo: their y, height and colour. */
const BOTTLES: [y: number, height: number, colour: string][] = [
  [0.2, 8, '#8f6fe0'],
  [0.36, 6, COLOURS.teal],
];

export default {
  name: 'Grooming table',
  category: 'pets',
  searchWords: 'animal brush comb wash shampoo',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addBox, addCylinder, addBall, addMark } = shapes;
    addLegs(
      shapes,
      { minX: 0.14, minY: 0.1, maxX: 0.86, maxY: 0.9 },
      { height: 15, thickness: 0.1, colour: COLOURS.metal },
    );

    // Shelf with folded towels
    startShape();
    addBox(0.17, 0.13, 4, 0.83, 0.87, 5.5, shadeColour(COLOURS.metal, 0.2));

    for (const [i, colour] of ['#fffdf6', '#8fd3e8', '#fffdf6'].entries()) {
      startShape();
      addBox(0.3, 0.24, 5.5 + i * 2, 0.72, 0.62, 7.5 + i * 2, colour, { chamfer: 0.03, bevel: 0.02 });
    }

    // Top with a soft mat
    startShape();
    addBox(0.08, 0.05, 15, 0.92, 0.95, 17, COLOURS.cream, { bevel: 0.02 });
    startShape();
    addBox(0.34, 0.12, 17, 0.87, 0.88, 18.5, MAT, { chamfer: 0.06, bevel: 0.03 });

    for (const [y, height, colour] of BOTTLES) {
      startShape();
      addCylinder(0.21, y, 0.07, 17, 17 + height, colour, { bevel: 0.03 });
      addCylinder(0.21, y, 0.03, 17 + height, 19 + height, '#fffdf6');
      addMark({ x: 0.27, y: y + 0.02, z: 18 + height / 2 }, 2, 2, '#fffdf6');
    }

    // Brush on the mat
    startShape();
    addBox(0.52, 0.52, 18.5, 0.68, 0.78, 20, '#e9edf6');
    addBox(0.5, 0.5, 20, 0.7, 0.8, 22, COLOURS.wood, { chamfer: 0.04, bevel: 0.02 });
    addBox(0.57, 0.28, 20, 0.63, 0.5, 22, COLOURS.wood);

    // Rubber duck
    startShape();
    addBall({ x: 0.22, y: 0.7, z: 19.5 }, { x: 0.11, y: 0.1, z: 2.6 }, '#ffc94d', { minZ: 17 });
    startShape();
    addBall({ x: 0.25, y: 0.7, z: 24 }, { x: 0.075, y: 0.075, z: 2.3 }, '#ffd86e');
    addMark({ x: 0.32, y: 0.7, z: 23.5 }, 2, 1, '#ee8a3c');
  },
} satisfies SolidDefinition;
