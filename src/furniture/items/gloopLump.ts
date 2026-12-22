import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';
import { DRAIN } from '../drainShape';

/** A few lumps of gloop that drift on the water of the storm drains. */
export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  isOnWater: true,
  build({ startShape, addBall, addMark }) {
    startShape();
    addBall({ x: 0.48, y: 0.5, z: 0 }, { x: 0.24, y: 0.2, z: 3.4 }, DRAIN.gloop, { minZ: 0 });
    addMark({ x: 0.56, y: 0.44, z: 2.6 }, 2, 1, shadeColour(DRAIN.gloop, 0.6));
    startShape();
    addBall({ x: 0.72, y: 0.34, z: 0 }, { x: 0.12, y: 0.11, z: 2.2 }, shadeColour(DRAIN.gloop, 0.1), { minZ: 0 });
    startShape();
    addBall({ x: 0.28, y: 0.74, z: 0 }, { x: 0.09, y: 0.1, z: 1.6 }, shadeColour(DRAIN.gloop, -0.08), { minZ: 0 });
  },
} satisfies SolidDefinition;
