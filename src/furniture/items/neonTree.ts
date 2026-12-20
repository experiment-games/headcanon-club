import { NEON } from '../cityShape';
import type { SolidDefinition } from '../definition';

const TRUNK = '#34324f';

/** The branches: where each starts, which way it goes in degrees, how long it is in pixels, and its colour. */
const BRANCHES = [
  { z: 22, twist: 0, length: 20, colour: NEON.pink },
  { z: 26, twist: 120, length: 22, colour: NEON.violet },
  { z: 30, twist: 240, length: 20, colour: NEON.pink },
  { z: 36, twist: 60, length: 17, colour: NEON.violet },
  { z: 40, twist: 180, length: 16, colour: NEON.pink },
  { z: 44, twist: 300, length: 15, colour: NEON.violet },
];

/** A tree of light, in a pot of dark stone. */
export default {
  name: 'Neon tree',
  category: 'scenery',
  width: 1,
  depth: 1,
  height: 78,
  isBuilding: true,
  getLight: () => ({ z: 44, radius: 84, colour: NEON.pink, intensity: 0.85 }),
  build({ startShape, addBox, addCylinder, addBall, turnParts }) {
    startShape();
    addBox(0.2, 0.2, 0, 0.8, 0.8, 9, TRUNK, { chamfer: 0.1, bevel: 0.04 });
    addBox(0.195, 0.195, 5, 0.805, 0.805, 6.4, NEON.cyan, { chamfer: 0.1, isGlowing: true });
    startShape();
    addCylinder(0.5, 0.5, 0.075, 9, 56, TRUNK, { taper: 0.03 });

    for (const { z, twist, length, colour } of BRANCHES) {
      turnParts({ x: 0.5, y: 0.5, z }, { forward: 58, twist }, () => {
        startShape();
        addBox(0.475, 0.475, z, 0.525, 0.525, z + length, colour, { isGlowing: true });

        for (const share of [0.55, 0.8, 1]) {
          addBall({ x: 0.5, y: 0.5, z: z + length * share }, { x: 0.13, y: 0.13, z: 3.2 }, colour);
        }
      });
    }

    startShape();
    addBall({ x: 0.5, y: 0.5, z: 60 }, { x: 0.2, y: 0.2, z: 6 }, '#ffb3d6');
    addBall({ x: 0.5, y: 0.5, z: 67 }, { x: 0.11, y: 0.11, z: 4 }, '#ffd6ea');
  },
} satisfies SolidDefinition;
