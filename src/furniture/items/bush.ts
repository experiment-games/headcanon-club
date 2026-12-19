import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { Point3D } from '../../types';
import type { SolidDefinition } from '../definition';

const LEAVES = '#3f9150';

/** Balls of leaves: where they are, and how large. */
const CLUMPS: [centre: Point3D, radius: number][] = [
  [{ x: 0.36, y: 0.4, z: 8 }, 0.3],
  [{ x: 0.66, y: 0.36, z: 9 }, 0.28],
  [{ x: 0.4, y: 0.68, z: 7 }, 0.27],
  [{ x: 0.66, y: 0.66, z: 8 }, 0.3],
  [{ x: 0.5, y: 0.5, z: 15 }, 0.3],
];

const BERRIES: Point3D[] = [
  { x: 0.82, y: 0.5, z: 15 },
  { x: 0.7, y: 0.88, z: 9 },
  { x: 0.9, y: 0.72, z: 6 },
  { x: 0.5, y: 0.82, z: 17 },
];

export default {
  name: 'Bush',
  category: 'scenery',
  width: 1,
  depth: 1,
  build({ startShape, addBall, addMark }) {
    for (const [centre, radius] of CLUMPS) {
      startShape();
      addBall(centre, { x: radius, y: radius, z: radius * 22 }, shadeColour(LEAVES, (centre.z - 8) / 40));
    }

    for (const berry of BERRIES) {
      addMark(berry, 1, 1, COLOURS.coral);
    }
  },
} satisfies SolidDefinition;
