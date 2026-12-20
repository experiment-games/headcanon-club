import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const CORK = '#b98552';
const FRONT = 0.5;

/** What hangs on it: the middle, the size and the colour of every paper. */
const PAPERS = [
  { y: 0.45, z: 45, width: 0.34, height: 11, colour: '#fffdf6' },
  { y: 1.05, z: 47, width: 0.28, height: 9, colour: '#fff0c4' },
  { y: 1.62, z: 44, width: 0.34, height: 12, colour: '#fffdf6' },
  { y: 0.5, z: 29, width: 0.28, height: 9, colour: '#fff0c4' },
  { y: 1.1, z: 30, width: 0.36, height: 12, colour: '#fffdf6' },
  { y: 1.66, z: 28, width: 0.26, height: 9, colour: '#cfe8f2' },
];

/** Which papers have a thread between them. */
const THREADS = [
  [0, 4],
  [1, 4],
  [2, 4],
  [3, 4],
];
const THREAD_STEPS = 14;

export default {
  name: 'Case board',
  category: 'scenery',
  width: 1,
  depth: 2,
  useTile: [1, 1],
  getLight: () => ({ z: 50, position: [0.9, 1], radius: 70, colour: '#ffd98a', intensity: 0.7 }),
  build({ startShape, addBox, addMark, addCylinder }) {
    for (const y of [0.16, 1.78]) {
      startShape();
      addBox(0.24, y, 0, 0.76, y + 0.06, 3, COLOURS.darkWood);
      addBox(0.4, y, 2, 0.46, y + 0.06, 60, COLOURS.darkWood);
    }

    startShape();
    addBox(0.38, 0.06, 19, 0.47, 1.94, 56, COLOURS.wood, { bevel: 0.02 });
    startShape();
    addBox(0.47, 0.14, 21, FRONT - 0.01, 1.86, 54, CORK);

    for (const { y, z, width, height, colour } of PAPERS) {
      startShape();
      const [minY, minZ] = [y - width / 2, z - height / 2];
      addBox(FRONT - 0.01, minY, minZ, FRONT + 0.01, minY + width, minZ + height, colour);
      addMark({ x: FRONT + 0.01, y, z: z - 1 }, 3, 4, shadeColour(colour, -0.38));
      addMark({ x: FRONT + 0.01, y, z: z + 2 }, 2, 2, '#c98d63');
      addMark({ x: FRONT + 0.01, y, z: z + height / 2 - 1 }, 1, 1, '#d9423c');
    }

    for (const [from, to] of THREADS) {
      const start = PAPERS[from];
      const end = PAPERS[to];
      startShape();

      for (let i = 0; i < THREAD_STEPS; i++) {
        const share = i / (THREAD_STEPS - 1);
        const y = start.y + (end.y - start.y) * share;
        const z = start.z + start.height / 2 - 1 + (end.z + end.height / 2 - start.z - start.height / 2) * share;
        addBox(FRONT + 0.01, y - 0.02, z - 0.5, FRONT + 0.02, y + 0.02, z + 0.5, '#d9423c');
      }
    }

    // A small lamp that shines on it
    startShape();
    addBox(0.4, 0.94, 56, 0.72, 1, 58, COLOURS.dark);
    startShape();
    addCylinder(0.72, 0.97, 0.09, 54, 58, COLOURS.mustard, { taper: 0.04 });
    addCylinder(0.72, 0.97, 0.06, 53, 54, '#fff3c4', { isGlowing: true });
  },
} satisfies SolidDefinition;
