import { addDistantTower, CONCRETE, NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

const TOP = 58;

/** Only stands far below the night city. */
export default {
  name: 'City block',
  category: 'scenery',
  width: 1,
  depth: 1,
  height: 68,
  isBuilding: true,
  build(shapes) {
    const { startShape, addBox } = shapes;
    addDistantTower(shapes, {
      walls: { minX: 0.04, minY: 0.04, maxX: 0.96, maxY: 0.96 },
      bottom: 0,
      top: TOP,
      colour: CONCRETE.plum,
      seed: 21,
    });

    // A lit board on the roof
    startShape();
    addBox(0.46, 0.16, TOP + 3, 0.54, 0.84, TOP + 13, '#34324f');
    startShape();
    addBox(0.44, 0.22, TOP + 5, 0.56, 0.78, TOP + 11, NEON.violet, { isGlowing: true });
  },
} satisfies SolidDefinition;
