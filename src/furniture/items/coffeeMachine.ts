import { COLOURS } from '../../drawing/palette';
import { addCounter } from '../counterShape';
import type { SolidDefinition } from '../definition';

const CASING = '#c8453c';

export default {
  name: 'Coffee machine',
  category: 'work',
  searchWords: 'cafe espresso drink',
  width: 1,
  depth: 1,
  isCounter: true,
  build(shapes) {
    const { startShape, addBox, addCylinder, addMark } = shapes;
    addCounter(shapes);

    // Machine, with its controls on the side of the bartender
    startShape();
    addBox(0.48, 0.18, 18, 0.7, 0.82, 19, COLOURS.dark);
    startShape();
    addBox(0.14, 0.16, 18, 0.5, 0.84, 34, CASING, { chamfer: 0.03 });
    startShape();
    addBox(0.4, 0.16, 28, 0.66, 0.84, 34, CASING, { chamfer: 0.03 });
    addMark({ x: 0.66, y: 0.32, z: 31 }, 1, 2, '#8ff0c8');
    addMark({ x: 0.66, y: 0.5, z: 31 }, 2, 2, '#fffdf6');
    addMark({ x: 0.66, y: 0.68, z: 31 }, 1, 2, '#ffc94d');
    startShape();
    addBox(0.12, 0.14, 34, 0.68, 0.86, 36, COLOURS.metal, { chamfer: 0.04, bevel: 0.03 });

    // Spouts above cups, and more cups on top
    for (const y of [0.33, 0.67]) {
      startShape();
      addBox(0.55, y - 0.03, 25, 0.61, y + 0.03, 28, COLOURS.dark);
      startShape();
      addCylinder(0.58, y, 0.06, 19, 22, COLOURS.cream, { taper: -0.015 });
      startShape();
      addCylinder(0.36, y, 0.08, 36, 39, COLOURS.cream, { taper: -0.015 });
    }
  },
} satisfies SolidDefinition;
