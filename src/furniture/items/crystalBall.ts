import { mixColours } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

/** The colour of the ball, per state. */
const BALL_COLOURS = ['#b79cff', '#5ec8ff', '#ff9ecb'];

export default {
  name: 'Crystal ball',
  category: 'fun',
  searchWords: 'magic wizard light glow',
  unlockPrice: 6,
  width: 1,
  depth: 1,
  stateCount: BALL_COLOURS.length,
  interaction: {
    use({ furniture }) {
      furniture.state = (furniture.state + 1) % BALL_COLOURS.length;
    },
  },
  getLight: ({ state }) => ({ z: 24, radius: 48, colour: BALL_COLOURS[state], intensity: 0.8 }),
  build({ startShape, addCylinder, addBall, addMark }, state) {
    const colour = BALL_COLOURS[state];

    // A table under a cloth
    startShape();
    addCylinder(0.5, 0.5, 0.42, 0, 14, '#4a3b6b', { taper: 0.06 });
    startShape();
    addCylinder(0.5, 0.5, 0.425, 0, 2, COLOURS.mustard);
    startShape();
    addCylinder(0.5, 0.5, 0.37, 14, 15, '#5d4b86');

    // Foot
    startShape();
    addCylinder(0.5, 0.5, 0.17, 15, 18, COLOURS.mustard, { taper: 0.04 });

    startShape();
    addBall({ x: 0.5, y: 0.5, z: 24 }, { x: 0.27, y: 0.27, z: 7 }, colour);
    addMark({ x: 0.66, y: 0.6, z: 28 }, 3, 2, mixColours(colour, '#ffffff', 0.8));
    addMark({ x: 0.72, y: 0.5, z: 22 }, 2, 1, mixColours(colour, '#ffffff', 0.5));
    addMark({ x: 0.6, y: 0.72, z: 24 }, 1, 2, mixColours(colour, '#ffffff', 0.5));
  },
} satisfies SolidDefinition;
