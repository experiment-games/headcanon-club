import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';

const BEANBAG = '#7b6cf6';

export default {
  name: 'Beanbag',
  category: 'seats',
  searchWords: 'comfy seat chair pouf',
  unlockPrice: 5,
  width: 1,
  depth: 1,
  seats: [[0, 0]],
  seatHeight: 8,
  build({ startShape, addBall }) {
    const form = { squareness: 2.6 };
    startShape();
    addBall({ x: 0.52, y: 0.5, z: 3 }, { x: 0.43, y: 0.44, z: 6 }, BEANBAG, { minZ: 0 }, form);
    startShape('back');
    addBall({ x: 0.28, y: 0.5, z: 6 }, { x: 0.2, y: 0.41, z: 11 }, BEANBAG, { minZ: 3 }, form);

    // Where the fabric is tied together
    startShape('back');
    addBall({ x: 0.28, y: 0.5, z: 17 }, { x: 0.06, y: 0.07, z: 1.6 }, shadeColour(BEANBAG, -0.2));
  },
} satisfies SolidDefinition;
