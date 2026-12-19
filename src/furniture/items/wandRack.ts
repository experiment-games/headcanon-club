import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const BOARDS = [0, 21];
const BOARD_HEIGHT = 3;
const TOP = 43;
const STICK_LENGTH = 10;
const PLACES = [0.27, 0.5, 0.73];

/** The wands on each board, from left to right: the colour of the stick and the tip. */
const WANDS = [
  [
    { stick: '#e8d3a8', tip: '#f08bb8' },
    { stick: '#b9733f', tip: '#6cc873' },
    { stick: '#b79cff', tip: '#ffd75e' },
  ],
  [
    { stick: '#b79cff', tip: '#5ec8ff' },
    { stick: '#e8d3a8', tip: '#ffd75e' },
    { stick: '#b9733f', tip: '#ee6a5b' },
  ],
];

export default {
  name: 'Wand rack',
  category: 'decoration',
  searchWords: 'magic wizard shop castle spell',
  givesThing: 'wand',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addBall }) {
    startShape();
    addBox(0.06, 0.1, 2, 0.12, 0.9, TOP, COLOURS.navy);

    for (const y of [0.04, 0.88]) {
      startShape();
      addBox(0.04, y, 0, 0.4, y + 0.08, TOP, COLOURS.wood);
    }

    BOARDS.forEach((z, board) => {
      startShape();
      addBox(0.06, 0.12, z, 0.42, 0.88, z + BOARD_HEIGHT, COLOURS.wood);

      WANDS[board].forEach(({ stick, tip }, i) => {
        const y = PLACES[i];
        const bottom = z + BOARD_HEIGHT;
        startShape();
        addBox(0.25, y - 0.03, bottom, 0.31, y + 0.03, bottom + STICK_LENGTH, stick);
        startShape();
        addBall({ x: 0.28, y, z: bottom + STICK_LENGTH + 1 }, { x: 0.09, y: 0.09, z: 2.5 }, tip);
      });
    });

    startShape();
    addBox(0.02, 0.02, TOP, 0.44, 0.98, TOP + 3, COLOURS.wood, { bevel: 0.025 });
  },
} satisfies SolidDefinition;
