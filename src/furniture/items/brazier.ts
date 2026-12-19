import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

/** The height of each flame, per frame. */
const FLAMES = [
  [12, 8, 9],
  [9, 11, 7],
  [13, 7, 11],
];

const FLAME_PLACES = [
  { x: 0.5, y: 0.5 },
  { x: 0.58, y: 0.38 },
  { x: 0.42, y: 0.6 },
];

export default {
  name: 'Fire bowl',
  category: 'lights',
  searchWords: 'light fire flame torch castle garden',
  unlockPrice: 15,
  width: 1,
  depth: 1,
  frameCount: 3,
  framesPerSecond: 5,
  getLight: () => ({ z: 26, radius: 78, colour: '#ffa64d', intensity: 0.9 }),
  build({ startShape, addCylinder }, _variant, frame) {
    startShape();
    addCylinder(0.5, 0.5, 0.2, 0, 3, COLOURS.dark, { taper: 0.05 });
    addCylinder(0.5, 0.5, 0.06, 3, 14, COLOURS.dark);
    startShape();
    addCylinder(0.5, 0.5, 0.16, 14, 20, COLOURS.dark, { taper: -0.16 });
    startShape();
    addCylinder(0.5, 0.5, 0.27, 19, 21, '#ff7a3c', { isGlowing: true });

    FLAME_PLACES.forEach(({ x, y }, i) => {
      const height = FLAMES[frame][i];
      startShape();
      addCylinder(x, y, 0.13, 20, 20 + height, i ? '#ff9a3c' : '#ffc94d', { taper: 0.11, isGlowing: true });
    });
  },
} satisfies SolidDefinition;
