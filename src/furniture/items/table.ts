import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Café table',
  category: 'tables',
  searchWords: 'cafe dining desk',
  width: 1,
  depth: 1,
  build({ startShape, addCylinder, addBall }) {
    startShape();
    addCylinder(0.5, 0.5, 0.26, 0, 2, COLOURS.dark, { bevel: 0.05 });
    startShape();
    addCylinder(0.5, 0.5, 0.07, 2, 14, COLOURS.metal);
    startShape();
    addCylinder(0.5, 0.5, 0.45, 14, 17, COLOURS.cream, { bevel: 0.03 });

    // Vase with a flower
    startShape();
    addCylinder(0.4, 0.42, 0.07, 17, 22, COLOURS.coral, { taper: 0.02 });
    startShape();
    addCylinder(0.4, 0.42, 0.02, 22, 25, COLOURS.leaf);
    startShape();
    addBall({ x: 0.4, y: 0.42, z: 26 }, { x: 0.07, y: 0.07, z: 1.8 }, COLOURS.mustard);

    // Cup on a saucer
    startShape();
    addCylinder(0.64, 0.64, 0.12, 17, 18, '#fffdf6');
    startShape();
    addCylinder(0.64, 0.64, 0.065, 18, 21, COLOURS.teal, { taper: -0.015 });
  },
} satisfies SolidDefinition;
