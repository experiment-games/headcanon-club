import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

/** Where the candles stand, and how high their holders are. */
const CANDLES = [
  { y: 0.24, z: 25 },
  { y: 0.5, z: 30 },
  { y: 0.76, z: 25 },
];

/** How high the flame of each candle is, per frame. */
const FLAME_HEIGHTS = [
  [4, 5, 4],
  [5, 4, 4],
  [4, 4, 5],
];

export default {
  name: 'Candle stand',
  category: 'lights',
  searchWords: 'light candles castle wizard',
  width: 1,
  depth: 1,
  frameCount: 3,
  framesPerSecond: 4,
  getLight: () => ({ z: 38, radius: 72, colour: '#ffc46b', intensity: 0.95 }),
  build({ startShape, addCylinder, addBox, addBall }, _variant, frame) {
    startShape();
    addCylinder(0.5, 0.5, 0.22, 0, 2, COLOURS.dark, { bevel: 0.06 });
    startShape();
    addCylinder(0.5, 0.5, 0.045, 2, 30, COLOURS.metal);
    startShape();
    addBox(0.47, 0.2, 21, 0.53, 0.8, 23, COLOURS.metal);

    CANDLES.forEach(({ y, z }, i) => {
      const flame = FLAME_HEIGHTS[frame][i];
      startShape();
      addBox(0.47, y - 0.03, 22, 0.53, y + 0.03, z, COLOURS.metal);
      addCylinder(0.5, y, 0.11, z, z + 2, COLOURS.metal, { taper: -0.02 });
      startShape();
      addCylinder(0.5, y, 0.07, z + 2, z + 10, '#fff6e4');
      startShape();
      addCylinder(0.5, y, 0.06, z + 11, z + 11 + flame, '#ffb03c', { taper: 0.05, isGlowing: true });
      addBall({ x: 0.52, y, z: z + 12 }, { x: 0.035, y: 0.035, z: 1.5 }, '#fff3b0');
    });
  },
} satisfies SolidDefinition;
