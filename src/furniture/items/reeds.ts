import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';

const STALK = '#6f9f4a';
const HEAD = '#7a4a2c';

/** Where every stalk stands, how tall it is, and whether it has a brown head. */
const STALKS: [x: number, y: number, height: number, hasHead: boolean][] = [
  [0.3, 0.35, 24, true],
  [0.48, 0.3, 17, false],
  [0.62, 0.5, 28, true],
  [0.38, 0.62, 19, false],
  [0.7, 0.72, 22, true],
  [0.52, 0.78, 14, false],
  [0.24, 0.55, 15, false],
];

export default {
  name: 'Reeds',
  category: 'scenery',
  width: 1,
  depth: 1,
  build({ startShape, addCylinder }) {
    for (const [x, y, height, hasHead] of STALKS) {
      startShape();
      addCylinder(x, y, 0.03, 0, height, shadeColour(STALK, (height - 20) / 60));

      if (hasHead) {
        startShape();
        addCylinder(x, y, 0.06, height - 8, height - 1, HEAD, { bevel: 0.02 });
      }
    }
  },
} satisfies SolidDefinition;
