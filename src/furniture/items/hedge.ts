import { shadeColour } from '../../drawing/colour';
import { createRandom } from '../../random';
import type { SolidDefinition } from '../definition';

const LEAVES = '#4c9d55';
const HEIGHT = 15;
const LEAF_COUNT = 26;

export default {
  name: 'Hedge',
  category: 'scenery',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addMark }) {
    const random = createRandom(7);
    startShape();
    addBox(0.1, 0, 0, 0.9, 1, HEIGHT, LEAVES, { bevel: 0.05 });

    // Leaves on the front, the side and the top in turns
    for (let i = 0; i < LEAF_COUNT; i++) {
      const along = random();
      const other = random();
      const point = [
        { x: 0.9, y: along, z: other * HEIGHT },
        { x: 0.1 + along * 0.8, y: 1, z: other * HEIGHT },
        { x: 0.1 + along * 0.8, y: other, z: HEIGHT },
      ][i % 3];
      addMark(point, 2, 1, shadeColour(LEAVES, random() < 0.5 ? -0.2 : 0.2));
    }
  },
} satisfies SolidDefinition;
