import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const CABINET = COLOURS.plum;

export default {
  name: 'Arcade',
  category: 'fun',
  searchWords: 'game machine play',
  width: 1,
  depth: 1,
  frameCount: 2,
  framesPerSecond: 2,
  getLight: () => ({ z: 24, radius: 38, colour: '#5ef2ff', intensity: 0.55 }),
  build({ startShape, addBox, addBall, addMark }, _variant, frame) {
    startShape();
    addBox(0.12, 0.16, 0, 0.74, 0.84, 35, CABINET);

    // Coin slot
    addMark({ x: 0.74, y: 0.5, z: 5 }, 3, 3, COLOURS.dark);
    addMark({ x: 0.74, y: 0.5, z: 5 }, 1, 2, COLOURS.mustard);

    // Screen, with a rocket that shoots at a visitor from space
    startShape();
    addBox(0.74, 0.2, 14, 0.78, 0.8, 34, COLOURS.dark);
    startShape();
    addBox(0.78, 0.26, 17, 0.79, 0.74, 32, frame ? '#2b6f9c' : '#2f7aa8', { isGlowing: true });
    addMark({ x: 0.79, y: frame ? 0.42 : 0.52, z: 28 }, 3, 2, '#9bffd9');
    addMark({ x: 0.79, y: 0.5, z: frame ? 25 : 23 }, 1, 2, '#fffbe0');
    addMark({ x: 0.79, y: 0.5, z: 19 }, 3, 1, '#ff8fc0');

    // Controls
    startShape();
    addBox(0.74, 0.16, 9, 0.98, 0.84, 13, shadeColour(CABINET, -0.25), { bevel: 0.02 });
    addMark({ x: 0.87, y: 0.6, z: 13 }, 2, 1, COLOURS.mustard);
    addMark({ x: 0.87, y: 0.72, z: 13 }, 2, 1, '#4fd1b8');
    startShape();
    addBox(0.84, 0.33, 13, 0.88, 0.37, 16, COLOURS.metal);
    startShape();
    addBall({ x: 0.86, y: 0.35, z: 17 }, { x: 0.06, y: 0.06, z: 1.8 }, COLOURS.coral);

    // Sides that stick out around the screen
    for (const y of [0.11, 0.84]) {
      startShape();
      addBox(0.1, y, 0, 0.84, y + 0.05, 36, shadeColour(CABINET, 0.12));
    }

    // Sign
    startShape();
    addBox(0.1, 0.1, 35, 0.86, 0.9, 41, COLOURS.mustard, { bevel: 0.02, isGlowing: true });
    addMark({ x: 0.86, y: 0.34, z: 38 }, 2, 2, CABINET);
    addMark({ x: 0.86, y: 0.5, z: 38 }, 2, 2, COLOURS.coral);
    addMark({ x: 0.86, y: 0.66, z: 38 }, 2, 2, CABINET);
  },
} satisfies SolidDefinition;
