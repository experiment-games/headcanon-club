import { addDistantTower, CONCRETE, NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

const TOP = 108;

/** Only stands far below the night city. */
export default {
  name: 'City tower',
  category: 'scenery',
  width: 1,
  depth: 1,
  height: 138,
  isBuilding: true,
  build(shapes) {
    const { startShape, addCylinder, addBall } = shapes;
    addDistantTower(shapes, {
      walls: { minX: 0.1, minY: 0.1, maxX: 0.9, maxY: 0.9 },
      bottom: 0,
      top: 84,
      colour: CONCRETE.navy,
      seed: 5,
    });
    addDistantTower(shapes, {
      walls: { minX: 0.22, minY: 0.22, maxX: 0.78, maxY: 0.78 },
      bottom: 87,
      top: TOP,
      colour: CONCRETE.navy,
      seed: 8,
    });
    startShape();
    addCylinder(0.5, 0.5, 0.04, TOP + 3, TOP + 24, '#34324f');
    addBall({ x: 0.5, y: 0.5, z: TOP + 25 }, { x: 0.07, y: 0.07, z: 1.8 }, NEON.pink);
  },
} satisfies SolidDefinition;
