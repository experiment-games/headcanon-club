import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addLegs } from '../legShape';

export default {
  name: 'Coffee table',
  category: 'tables',
  searchWords: 'low desk',
  width: 1,
  depth: 2,
  build(shapes) {
    const { startShape, addBox, addCylinder } = shapes;
    addLegs(
      shapes,
      { minX: 0.18, minY: 0.18, maxX: 0.82, maxY: 1.82 },
      { height: 7, thickness: 0.11, colour: COLOURS.darkWood },
    );

    // Lower shelf and top
    startShape();
    addBox(0.22, 0.22, 2, 0.78, 1.78, 3, COLOURS.darkWood);
    startShape();
    addBox(0.12, 0.12, 7, 0.88, 1.88, 10, COLOURS.wood, { chamfer: 0.06, bevel: 0.025 });

    // Two books and a mug
    startShape();
    addBox(0.3, 0.4, 10, 0.68, 0.92, 12, COLOURS.teal);
    startShape();
    addBox(0.34, 0.46, 12, 0.64, 0.84, 14, COLOURS.coral);
    startShape();
    addCylinder(0.5, 1.38, 0.08, 10, 14, COLOURS.cream);
    addCylinder(0.5, 1.38, 0.055, 14, 14.5, '#6b3f24');
  },
} satisfies SolidDefinition;
