import { COLOURS } from '../../drawing/palette';
import { addSign } from '../buildingShape';
import type { SolidDefinition } from '../definition';

const BEAM = { minX: 0.3, minY: 0, maxX: 0.72, maxY: 3 };
const BAND_COUNT = 6;

/** Where the pillars are, and the colour of the flag on each. */
const PILLARS: [y: number, flag: string][] = [
  [0.06, COLOURS.mustard],
  [2.46, COLOURS.teal],
];

export default {
  name: 'Sports gate',
  category: 'scenery',
  width: 1,
  depth: 3,
  height: 92,
  entrance: [1, 1],
  getLight: (_furniture, { isDark }) =>
    isDark ? { z: 40, position: [0.9, 1.5], radius: 64, colour: '#ffd98a', intensity: 0.7 } : null,
  build(shapes) {
    const { startShape, addBox, addCylinder } = shapes;

    for (const [y, flag] of PILLARS) {
      startShape();
      addBox(0.22, y - 0.04, 0, 0.8, y + 0.52, 6, '#a7a5b8');

      for (let i = 0; i < BAND_COUNT; i++) {
        startShape();
        addBox(0.28, y, 6 + i * 8, 0.74, y + 0.48, 14 + i * 8, i % 2 ? '#fffdf6' : COLOURS.coral);
      }

      startShape();
      addCylinder(0.5, y + 0.24, 0.035, 66, 88, COLOURS.metal);
      startShape();
      addBox(0.48, y + 0.24, 78, 0.52, y + 0.54, 87, flag);
    }

    startShape();
    addBox(BEAM.minX, BEAM.minY, 54, BEAM.maxX, BEAM.maxY, 66, COLOURS.navy, { bevel: 0.03 });
    addSign(shapes, BEAM, 1.5, 53, 'shoe', COLOURS.cream);
  },
} satisfies SolidDefinition;
