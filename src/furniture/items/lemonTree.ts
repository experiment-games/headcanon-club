import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { Point3D } from '../../types';
import type { SolidDefinition } from '../definition';

const LEAVES = '#4aa35c';
const LEMON = '#ffd84a';
const GLAZE = '#2f6fb0';

/** Balls of leaves: where they are, and how large. */
const CROWN: [centre: Point3D, radius: number][] = [
  [{ x: 0.4, y: 0.4, z: 44 }, 0.3],
  [{ x: 0.36, y: 0.64, z: 40 }, 0.25],
  [{ x: 0.64, y: 0.36, z: 40 }, 0.25],
  [{ x: 0.6, y: 0.62, z: 38 }, 0.27],
  [{ x: 0.5, y: 0.5, z: 49 }, 0.25],
];

const LEMONS: Point3D[] = [
  { x: 0.8, y: 0.7, z: 37 },
  { x: 0.56, y: 0.86, z: 40 },
  { x: 0.84, y: 0.44, z: 43 },
  { x: 0.68, y: 0.68, z: 48 },
  { x: 0.3, y: 0.84, z: 44 },
  { x: 0.16, y: 0.4, z: 42 },
  { x: 0.4, y: 0.14, z: 44 },
];

export default {
  name: 'Lemon tree',
  category: 'garden',
  searchWords: 'plant fruit citrus',
  unlockPrice: 15,
  width: 1,
  depth: 1,
  build({ startShape, addCylinder, addBall }) {
    // Glazed pot with a light band
    startShape();
    addCylinder(0.5, 0.5, 0.22, 0, 4, GLAZE, { taper: -0.03 });
    addCylinder(0.5, 0.5, 0.25, 4, 8, '#f4f6ff', { taper: -0.03 });
    addCylinder(0.5, 0.5, 0.28, 8, 12, GLAZE, { taper: -0.02 });
    startShape();
    addCylinder(0.5, 0.5, 0.33, 12, 14, shadeColour(GLAZE, 0.16));
    startShape();
    addCylinder(0.5, 0.5, 0.28, 14, 14.5, '#5b3a2c');
    startShape();
    addCylinder(0.5, 0.5, 0.055, 14, 36, COLOURS.darkWood, { taper: 0.01 });

    // Higher leaves get more light.
    for (const [centre, radius] of CROWN) {
      const colour = mixColours(shadeColour(LEAVES, -0.14), COLOURS.lightLeaf, (centre.z - 38) / 14);
      startShape();
      addBall(centre, { x: radius, y: radius, z: radius * 24 }, colour);
    }

    for (const lemon of LEMONS) {
      startShape();
      addBall(lemon, { x: 0.065, y: 0.065, z: 1.9 }, LEMON);
    }
  },
} satisfies SolidDefinition;
