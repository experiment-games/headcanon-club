import { COLOURS } from '../../drawing/palette';
import { NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Light column',
  category: 'lights',
  searchWords: 'lamp neon tube city',
  width: 1,
  depth: 1,
  getLight: () => ({ z: 30, radius: 74, colour: NEON.violet, intensity: 0.8 }),
  build({ startShape, addCylinder, addBox }) {
    startShape();
    addCylinder(0.5, 0.5, 0.24, 0, 3, COLOURS.dark, { bevel: 0.03 });
    startShape();
    addCylinder(0.5, 0.5, 0.1, 3, 46, '#d9c6ff', { isGlowing: true });

    for (const z of [15, 31]) {
      startShape();
      addCylinder(0.5, 0.5, 0.12, z, z + 2, NEON.violet, { isGlowing: true });
    }

    startShape();
    addBox(0.34, 0.34, 46, 0.66, 0.66, 49, COLOURS.dark, { chamfer: 0.06, bevel: 0.03 });
  },
} satisfies SolidDefinition;
