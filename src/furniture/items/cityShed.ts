import { addDistantTower, CONCRETE } from '../cityShape';
import type { SolidDefinition } from '../definition';

const TOP = 20;

/** Only stands far below the night city. */
export default {
  name: 'City shed',
  category: 'scenery',
  width: 1,
  depth: 1,
  height: 30,
  isBuilding: true,
  build(shapes) {
    const { startShape, addBox, addCylinder } = shapes;
    addDistantTower(shapes, {
      walls: { minX: 0.05, minY: 0.05, maxX: 0.95, maxY: 0.95 },
      bottom: 0,
      top: TOP,
      colour: CONCRETE.slate,
      seed: 33,
    });
    startShape();
    addBox(0.18, 0.2, TOP + 3, 0.5, 0.52, TOP + 9, '#8d96b3', { bevel: 0.03 });
    startShape();
    addCylinder(0.7, 0.68, 0.11, TOP + 3, TOP + 7, '#8d96b3');
  },
} satisfies SolidDefinition;
