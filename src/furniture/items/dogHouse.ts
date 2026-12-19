import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const WALL = '#e0a65c';
const ROOF = '#d9503f';
const WALL_HEIGHT = 16;
const RIDGE_HEIGHT = 28;

/** How steep the roof is, in degrees, and how long each side of it is, in tiles. */
const ROOF_ANGLE = 52;
const ROOF_LENGTH = 0.82;

export default {
  name: 'Dog house',
  category: 'pets',
  searchWords: 'animal kennel home',
  unlockPrice: 25,
  width: 1,
  depth: 1,
  build({ startShape, addBox, addMark, turnParts }) {
    // Planks
    for (let z = 0; z < WALL_HEIGHT; z += 4) {
      startShape();
      addBox(0.14, 0.14, z, 0.84, 0.86, z + 4, shadeColour(WALL, (z / 4) % 2 ? 0.08 : -0.02));
    }

    startShape();
    addBox(0.14, 0.14, WALL_HEIGHT, 0.84, 0.86, RIDGE_HEIGHT - 1, shadeColour(WALL, 0.08), { taper: [0, 0.34] });

    // Round door with a light frame, and a bone above it
    startShape();
    addBox(0.84, 0.29, 0, 0.86, 0.71, 10, COLOURS.cream);
    addBox(0.84, 0.29, 10, 0.86, 0.71, 14, COLOURS.cream, { taper: [0, 0.11] });
    startShape();
    addBox(0.86, 0.34, 0, 0.87, 0.66, 9.5, '#3a2430');
    addBox(0.86, 0.34, 9.5, 0.87, 0.66, 12.5, '#3a2430', { taper: [0, 0.09] });
    startShape();
    addBox(0.84, 0.42, 16, 0.87, 0.58, 20, COLOURS.cream, { bevel: 0.01 });
    addMark({ x: 0.87, y: 0.5, z: 18 }, 3, 1, COLOURS.coral);

    // Roof of two slanted sides, with a bar along the top
    for (const side of [-1, 1]) {
      const start = side < 0 ? 0.5 - ROOF_LENGTH * 0.72 : 0.5;
      startShape();
      turnParts({ x: 0.5, y: 0.5, z: RIDGE_HEIGHT }, { sideways: -side * ROOF_ANGLE }, () =>
        addBox(0.06, start, RIDGE_HEIGHT, 0.95, start + ROOF_LENGTH * 0.72, RIDGE_HEIGHT + 2, ROOF),
      );
    }

    startShape();
    addBox(0.05, 0.45, RIDGE_HEIGHT, 0.96, 0.55, RIDGE_HEIGHT + 3, shadeColour(ROOF, 0.14), { bevel: 0.02 });
  },
} satisfies SolidDefinition;
