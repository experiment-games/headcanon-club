import { NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

const FRAME = '#34324f';
const SEAT = '#7f7ba6';

export default {
  name: 'City bench',
  category: 'scenery',
  width: 1,
  depth: 2,
  seats: [
    [0, 0],
    [0, 1],
  ],
  seatHeight: 11,
  build({ startShape, addBox }) {
    for (const y of [0.16, 1.68]) {
      startShape();
      addBox(0.2, y, 0, 0.82, y + 0.16, 9, FRAME);
    }

    startShape();
    addBox(0.16, 0.06, 9, 0.86, 1.94, 11, SEAT, { bevel: 0.03 });
    addBox(0.86, 0.1, 9, 0.88, 1.9, 10, NEON.violet, { isGlowing: true });
    startShape('back');
    addBox(0.1, 0.08, 14, 0.2, 1.92, 25, SEAT, { bevel: 0.03 });
    addBox(0.11, 0.24, 9, 0.17, 0.34, 16, FRAME);
    addBox(0.11, 1.66, 9, 0.17, 1.76, 16, FRAME);
  },
} satisfies SolidDefinition;
