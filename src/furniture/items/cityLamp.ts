import { NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

const POLE = '#34324f';

export default {
  name: 'City lamp',
  category: 'scenery',
  width: 1,
  depth: 1,
  height: 72,
  getLight: () => ({ z: 56, radius: 88, colour: '#bfeaff', intensity: 0.8 }),
  build({ startShape, addBox, addCylinder }) {
    startShape();
    addBox(0.36, 0.36, 0, 0.64, 0.64, 5, POLE, { chamfer: 0.05, bevel: 0.04 });
    addCylinder(0.5, 0.5, 0.05, 5, 64, POLE);

    // A ring of light around the pole
    startShape();
    addCylinder(0.5, 0.5, 0.075, 22, 25, NEON.pink, { isGlowing: true });

    // The arm reaches out over the floor.
    startShape();
    addBox(0.45, 0.46, 62, 1.16, 0.54, 65, POLE);
    startShape();
    addBox(0.66, 0.4, 60.5, 1.18, 0.6, 62, '#e4f8ff', { isGlowing: true });
  },
} satisfies SolidDefinition;
