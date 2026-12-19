import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const NEEDLES = '#2f7d5c';
const LAYER_COUNT = 4;

export default {
  name: 'Pine',
  category: 'scenery',
  width: 1,
  depth: 1,
  height: 82,
  build({ startShape, addCylinder }) {
    startShape();
    addCylinder(0.5, 0.5, 0.09, 0, 14, COLOURS.darkWood);

    for (let i = 0; i < LAYER_COUNT; i++) {
      const radius = 0.49 - i * 0.09;
      const bottom = 10 + i * 15;
      startShape();
      addCylinder(0.5, 0.5, radius, bottom, bottom + 24, shadeColour(NEEDLES, i * 0.07), {
        taper: radius - 0.04,
        catchesSnow: true,
      });
    }
  },
} satisfies SolidDefinition;
