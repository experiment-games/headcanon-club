import { COLOURS } from '../../drawing/palette';
import { addSign } from '../buildingShape';
import type { SolidDefinition } from '../definition';

const BOARD = { minX: 0.44, minY: 0, maxX: 0.5, maxY: 1 };

export default {
  name: 'Bus stop',
  category: 'scenery',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addCylinder, addBox } = shapes;
    startShape();
    addCylinder(0.47, 0.5, 0.17, 0, 3, COLOURS.dark, { bevel: 0.04 });
    startShape();
    addCylinder(0.47, 0.5, 0.045, 3, 56, COLOURS.metal);
    addSign(shapes, BOARD, 0.5, 40, 'bus', COLOURS.navy);

    // Timetable
    startShape();
    addBox(0.5, 0.36, 20, 0.54, 0.64, 32, '#fffdf6');
  },
} satisfies SolidDefinition;
