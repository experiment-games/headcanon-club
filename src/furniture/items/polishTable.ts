import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addLegs } from '../legShape';

/** The jars of polish: their x, y and colour. */
const JARS: [x: number, y: number, colour: string][] = [
  [0.28, 0.2, '#ff9ecb'],
  [0.28, 0.42, '#8fd3e8'],
  [0.28, 0.64, '#ffd98a'],
];

export default {
  name: 'Polish table',
  category: 'pets',
  searchWords: 'dragon scales shine clean cloth',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addBox, addCylinder, addMark, addBall } = shapes;
    addLegs(
      shapes,
      { minX: 0.14, minY: 0.1, maxX: 0.86, maxY: 0.9 },
      { height: 16, thickness: 0.1, colour: COLOURS.darkWood },
    );
    startShape();
    addBox(0.08, 0.05, 16, 0.92, 0.95, 18, COLOURS.wood, { bevel: 0.02 });

    for (const [x, y, colour] of JARS) {
      startShape();
      addCylinder(x, y, 0.09, 18, 25, colour);
      addCylinder(x, y, 0.1, 25, 27, COLOURS.metal);
      addMark({ x: x + 0.09, y, z: 22 }, 2, 3, '#fffdf6');
    }

    // A pile of cloths, and one scale that shines
    for (const [i, colour] of ['#fffdf6', '#f7c6d9', '#fffdf6'].entries()) {
      startShape();
      addBox(0.5, 0.14, 18 + i * 2, 0.84, 0.5, 20 + i * 2, shadeColour(colour, -0.02), { chamfer: 0.03, bevel: 0.02 });
    }

    startShape();
    addBall({ x: 0.68, y: 0.72, z: 18 }, { x: 0.15, y: 0.15, z: 4 }, '#3f9c8c', { minZ: 18 });
    addMark({ x: 0.76, y: 0.78, z: 20 }, 2, 2, '#e6f9ff');
  },
} satisfies SolidDefinition;
