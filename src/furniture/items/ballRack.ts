import { BASKETBALL, BASKETBALL_SEAM, COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const VOLLEYBALL = '#fff3d6';
const PLAYGROUND_BALL = '#e4503f';

/** The balls on each shelf, from left to right. */
const SHELVES = [
  [BASKETBALL, PLAYGROUND_BALL, BASKETBALL],
  [BASKETBALL, BASKETBALL, VOLLEYBALL],
];

export default {
  name: 'Ball rack',
  category: 'sport',
  searchWords: 'basketball volleyball storage',
  width: 1,
  depth: 2,
  build({ startShape, addBox, addBall, addMark }) {
    // Frame on wheels
    for (const y of [0.08, 1.8]) {
      startShape();
      addBox(0.2, y, 0, 0.32, y + 0.12, 3, COLOURS.dark);
      addBox(0.68, y, 0, 0.8, y + 0.12, 3, COLOURS.dark);
      startShape();
      addBox(0.18, y, 3, 0.82, y + 0.12, 6, COLOURS.navy);
      addBox(0.2, y, 6, 0.32, y + 0.12, 33, COLOURS.navy, { bevel: 0.02 });
    }

    SHELVES.forEach((colours, shelf) => {
      const bottom = 6 + shelf * 14;
      const front = 0.8 - shelf * 0.1;

      // Two rails, which the balls lie between
      for (const x of [0.3, front - 0.08]) {
        startShape();
        addBox(x, 0.14, bottom, x + 0.08, 1.86, bottom + 2, COLOURS.metal);
      }

      colours.forEach((colour, i) => {
        const middle = { x: (0.3 + front) / 2, y: 0.45 + i * 0.55, z: bottom + 6 };
        startShape();
        addBall(middle, { x: 0.21, y: 0.21, z: 4.7 }, colour);

        if (colour === BASKETBALL) {
          addMark({ ...middle, x: middle.x + 0.2 }, 1, 8, BASKETBALL_SEAM);
          addMark({ ...middle, x: middle.x + 0.2 }, 8, 1, BASKETBALL_SEAM);
        } else if (colour === VOLLEYBALL) {
          addMark({ ...middle, x: middle.x + 0.2, z: middle.z + 1.5 }, 6, 1, '#6aa7d8');
          addMark({ ...middle, x: middle.x + 0.2, z: middle.z - 1.5 }, 6, 1, COLOURS.mustard);
        }
      });
    });
  },
} satisfies SolidDefinition;
