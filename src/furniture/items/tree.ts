import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { Point3D } from '../../types';
import type { SolidDefinition } from '../definition';

const LEAVES = '#4c9d55';

/** Balls of leaves: where they are, and how large. */
const CROWN: [centre: Point3D, radius: number][] = [
  [{ x: 0.72, y: 0.8, z: 52 }, 0.6],
  [{ x: 1.32, y: 0.72, z: 48 }, 0.56],
  [{ x: 0.7, y: 1.34, z: 46 }, 0.56],
  [{ x: 1.28, y: 1.3, z: 44 }, 0.6],
  [{ x: 0.98, y: 0.96, z: 64 }, 0.58],
  [{ x: 1.24, y: 1.1, z: 57 }, 0.46],
];

export default {
  name: 'Tree',
  category: 'scenery',
  width: 2,
  depth: 2,
  height: 84,
  build({ startShape, addCylinder, addBall }) {
    startShape();
    addCylinder(1, 1, 0.2, 0, 6, COLOURS.darkWood, { taper: 0.06 });
    addCylinder(1, 1, 0.14, 6, 44, COLOURS.darkWood, { taper: 0.03 });

    // Higher leaves get more light.
    for (const [centre, radius] of CROWN) {
      const colour = mixColours(shadeColour(LEAVES, -0.14), COLOURS.lightLeaf, (centre.z - 42) / 26);
      startShape();
      addBall(centre, { x: radius, y: radius, z: radius * 22 }, colour);
    }
  },
} satisfies SolidDefinition;
