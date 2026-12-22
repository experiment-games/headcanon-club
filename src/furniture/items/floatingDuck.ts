import type { SolidDefinition } from '../definition';

const YELLOW = '#ffd84a';

/** A rubber duck that fell down a drain in the street, and floats on the water of the storm drains. */
export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  isOnWater: true,
  build({ startShape, addBall, addBox, addMark }) {
    startShape();
    addBall({ x: 0.46, y: 0.5, z: 1.5 }, { x: 0.2, y: 0.16, z: 3.5 }, YELLOW, { minZ: 0 });
    addBall({ x: 0.58, y: 0.5, z: 6 }, { x: 0.12, y: 0.12, z: 3.2 }, YELLOW);
    addBall({ x: 0.3, y: 0.5, z: 3.5 }, { x: 0.07, y: 0.08, z: 1.8 }, YELLOW);
    addMark({ x: 0.68, y: 0.44, z: 6.8 }, 1, 1, '#2a2740');
    addMark({ x: 0.68, y: 0.56, z: 6.8 }, 1, 1, '#2a2740');
    startShape();
    addBox(0.67, 0.45, 4.6, 0.78, 0.55, 6, '#ff8a3c');
  },
} satisfies SolidDefinition;
