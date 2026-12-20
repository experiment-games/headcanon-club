import { NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

const TOP = 13;

export default {
  name: 'Skate rail',
  category: 'scenery',
  width: 1,
  depth: 5,
  isRail: true,
  build({ startShape, addBox }) {
    for (const y of [0.3, 1.75, 3.2, 4.64]) {
      startShape();
      addBox(0.34, y - 0.12, 0, 0.66, y + 0.18, 1.5, '#34324f', { bevel: 0.03 });
      addBox(0.46, y, 1, 0.54, y + 0.07, TOP - 2, '#8d96b3');
    }

    startShape();
    addBox(0.43, 0.08, TOP - 3, 0.57, 4.92, TOP, '#c3cbe4', { bevel: 0.02 });
    addBox(0.425, 0.14, TOP - 3, 0.575, 4.86, TOP - 2, NEON.pink, { isGlowing: true });
  },
} satisfies SolidDefinition;
