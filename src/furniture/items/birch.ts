import { mixColours } from '../../drawing/colour';
import type { Point3D } from '../../types';
import type { SolidDefinition } from '../definition';

const BARK = '#ece8dc';
const BARK_MARK = '#4a4458';
const LEAVES = '#7fbf5a';
const LIGHT_LEAVES = '#b5dc6e';

/** Balls of leaves: where they are, and how large. */
const CROWN: [centre: Point3D, radius: number][] = [
  [{ x: 0.36, y: 0.42, z: 44 }, 0.34],
  [{ x: 0.66, y: 0.4, z: 48 }, 0.32],
  [{ x: 0.42, y: 0.68, z: 50 }, 0.32],
  [{ x: 0.64, y: 0.64, z: 42 }, 0.3],
  [{ x: 0.5, y: 0.5, z: 60 }, 0.34],
  [{ x: 0.52, y: 0.52, z: 70 }, 0.24],
];

const MARK_HEIGHTS = [6, 13, 19, 27, 33];

export default {
  name: 'Birch',
  category: 'scenery',
  width: 1,
  depth: 1,
  height: 84,
  build({ startShape, addCylinder, addBall, addMark }) {
    startShape();
    addCylinder(0.5, 0.5, 0.08, 0, 46, BARK, { taper: 0.02 });

    MARK_HEIGHTS.forEach((z, i) => {
      addMark({ x: 0.5 + (i % 2 ? 0.07 : 0.03), y: 0.5 + (i % 2 ? 0.03 : 0.07), z }, 2, 1, BARK_MARK);
    });

    // Higher leaves get more light.
    for (const [centre, radius] of CROWN) {
      startShape();
      addBall(centre, { x: radius, y: radius, z: radius * 24 }, mixColours(LEAVES, LIGHT_LEAVES, (centre.z - 42) / 28));
    }
  },
} satisfies SolidDefinition;
