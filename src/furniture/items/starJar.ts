import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const NIGHT = '#34407f';
const STAR = '#ffd75e';

/** The stars in the jar: where they are, and how far they bob up and down. */
const STARS = [
  { x: 0.34, y: 0.62, z: 17, bob: 1 },
  { x: 0.62, y: 0.36, z: 18, bob: -1 },
  { x: 0.6, y: 0.66, z: 23, bob: 1 },
  { x: 0.36, y: 0.36, z: 26, bob: -1 },
  { x: 0.5, y: 0.52, z: 29, bob: 1 },
];

const BOBS = [0, 1, 2, 1];

export default {
  name: 'Jar of stars',
  category: 'work',
  searchWords: 'wand shop magic light glow castle',
  width: 1,
  depth: 1,
  stateCount: 2,
  frameCount: BOBS.length,
  framesPerSecond: 3,
  getLight: ({ state }) => ({ z: 24, radius: state ? 78 : 52, colour: STAR, intensity: state ? 1 : 0.7 }),
  build({ startShape, addBox, addCylinder, addBall, addHollowBox, addGlass }, _state, frame) {
    // A sturdy crate to stand on
    startShape();
    addBox(0.1, 0.1, 0, 0.9, 0.9, 12, COLOURS.wood, { bevel: 0.02 });

    for (const z of [1, 7]) {
      startShape();
      addBox(0.88, 0.12, z, 0.93, 0.88, z + 4, shadeColour(COLOURS.wood, 0.14));
      startShape();
      addBox(0.12, 0.88, z, 0.88, 0.93, z + 4, shadeColour(COLOURS.wood, 0.14));
    }

    startShape();
    addHollowBox(0.17, 0.17, 12, 0.83, 0.83, 35, NIGHT);

    for (const { x, y, z, bob } of STARS) {
      const height = z + bob * BOBS[frame];
      startShape();
      addBall({ x, y, z: height }, { x: 0.07, y: 0.07, z: 1.8 }, STAR);
      addBox(x - 0.02, y - 0.13, height - 0.5, x + 0.02, y + 0.13, height + 0.5, STAR, { isGlowing: true });
      addBox(x - 0.02, y - 0.03, height - 3, x + 0.02, y + 0.03, height + 3, STAR, { isGlowing: true });
    }

    startShape();
    addGlass(0.17, 0.17, 12, 0.83, 0.83, 35, '#a9c4ff', 0.16);
    startShape();
    addBox(0.15, 0.15, 35, 0.85, 0.85, 37, '#dfe8ff', { chamfer: 0.05 });
    startShape();
    addCylinder(0.5, 0.5, 0.26, 37, 41, '#c99761', { taper: 0.02, bevel: 0.03 });
  },
} satisfies SolidDefinition;
