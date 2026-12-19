import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const BRICK = '#b5573f';
const STONE = '#8f8a99';

/** Bricks that have another colour: their y in tiles and their height. */
const BRICKS = [
  [0.26, 8],
  [0.36, 15],
  [0.22, 22],
  [1.68, 11],
  [1.76, 18],
  [1.62, 24],
  [0.7, 31],
  [1.0, 29],
  [1.3, 32],
];

/** The height of each of the two flames in the fireplace, per frame. */
const FLAME_HEIGHTS = [
  [13, 9],
  [10, 14],
  [15, 11],
];

export default {
  name: 'Fireplace',
  category: 'lights',
  searchWords: 'light fire warm chimney',
  unlockPrice: 30,
  width: 1,
  depth: 2,
  frameCount: 3,
  framesPerSecond: 5,
  getLight: () => ({ z: 12, radius: 70, colour: '#ff9a3c', intensity: 0.9 }),
  build({ startShape, addBox, addCylinder, addBall, addMark }, _variant, frame) {
    const [firstFlame, secondFlame] = FLAME_HEIGHTS[frame];

    // Hearth
    startShape();
    addBox(0.06, 0.06, 0, 0.82, 1.94, 3, STONE, { bevel: 0.025 });

    // Chimney breast, around an opening for the fire
    startShape();
    addBox(0.12, 0.5, 3, 0.2, 1.5, 27, shadeColour(COLOURS.dark, -0.3));
    startShape();
    addBox(0.08, 0.12, 3, 0.12, 1.88, 27, BRICK);
    addBox(0.08, 0.12, 3, 0.6, 0.5, 27, BRICK);
    addBox(0.08, 1.5, 3, 0.6, 1.88, 27, BRICK);
    addBox(0.08, 0.12, 27, 0.6, 1.88, 34, BRICK);

    // Some bricks in other tones
    BRICKS.forEach(([y, z], i) => {
      addMark({ x: 0.6, y, z }, 3, 1, shadeColour(BRICK, i % 2 ? 0.16 : -0.3));
    });

    startShape();
    addBox(0.04, 0.04, 34, 0.7, 1.96, 37, COLOURS.darkWood, { bevel: 0.025 });

    // Fire on two logs
    for (const x of [0.28, 0.42]) {
      startShape();
      addBox(x, 0.64, 3, x + 0.11, 1.36, 6, COLOURS.darkWood);
    }

    for (const [y, height] of [
      [0.82, firstFlame],
      [1.18, secondFlame],
    ]) {
      startShape();
      addCylinder(0.38, y, 0.16, 6, 6 + height, '#ff8a2c', { taper: 0.14, isGlowing: true });
      addCylinder(0.46, y, 0.09, 6, 6 + height * 0.6, '#ffd75e', { taper: 0.08, isGlowing: true });
    }

    // Candle and vase on the mantelpiece
    startShape();
    addCylinder(0.36, 0.36, 0.07, 37, 43, COLOURS.cream);
    startShape();
    addCylinder(0.36, 0.36, 0.035, 43, 46, '#ffc94d', { taper: 0.03, isGlowing: true });
    startShape();
    addBall({ x: 0.36, y: 1.57, z: 40 }, { x: 0.13, y: 0.13, z: 3.5 }, COLOURS.teal, { minZ: 37 });
    addCylinder(0.36, 1.57, 0.06, 43, 45, COLOURS.teal, { taper: -0.02 });
  },
} satisfies SolidDefinition;
