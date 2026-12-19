import { shadeColour } from '../../drawing/colour';
import { GROUNDS } from '../../drawing/ground';
import { fillEllipse } from '../../drawing/pixels';
import type { Context2D, Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const SAND = GROUNDS.sand.colour;
const EGG = '#fffdf6';

/** What every letter of the pictures below stands for. */
const COLOURS: Record<string, string> = {
  w: EGG,
  s: shadeColour(EGG, -0.14),
  d: shadeColour(SAND, -0.3),
};

/** Every letter is a pixel, from top to bottom. An egg lies half in the sand. */
const WHOLE_EGG = ['.ww.', 'wwww', 'wwws', '.ss.', '.dd.'];
const OPEN_EGG = ['w.w.w', 'wwwws', '.wss.'];
const CHIP = ['ws'];

/** Where the eggs are, in pixels from the middle. */
const EGGS: Vector[] = [
  [-5, 0],
  [0, -2],
  [4, 1],
];

/** Where bits of shell landed when the young came out. */
const CHIPS: Vector[] = [
  [-1, -3],
  [7, -1],
  [-9, 2],
];

function drawPicture(context: Context2D, picture: string[], left: number, top: number): void {
  picture.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      if (letter !== '.') {
        context.fillStyle = COLOURS[letter];
        context.fillRect(left + x, top + y, 1, 1);
      }
    });
  });
}

/** A heap of sand with eggs in it. In state 1 it is open, with only the shells left. */
export default {
  name: 'Turtle nest',
  category: 'scenery',
  width: 1,
  depth: 1,
  isFlat: true,
  stateCount: 2,
  // Behind it, so that nobody hides what crawls out.
  useTile: [0, -1],
  draw({ context, toScreen }, _surroundings, state) {
    const [x, y] = toScreen(0.5, 0.5).map(Math.round);
    const isOpen = state === 1;
    fillEllipse(context, x, y + 1, 12, 6, shadeColour(SAND, -0.24));
    fillEllipse(context, x, y, 11, 5, shadeColour(SAND, -0.06));
    fillEllipse(context, x - 1, y - 1, 9, 4, shadeColour(SAND, 0.22));

    if (isOpen) {
      fillEllipse(context, x, y, 8, 3, shadeColour(SAND, -0.3));
      fillEllipse(context, x, y + 1, 7, 2, shadeColour(SAND, -0.42));

      for (const [chipX, chipY] of CHIPS) {
        drawPicture(context, CHIP, x + chipX, y + chipY);
      }
    } else {
      fillEllipse(context, x, y, 7, 3, shadeColour(SAND, -0.12));
    }

    for (const [i, [eggX, eggY]] of EGGS.entries()) {
      if (!isOpen) {
        drawPicture(context, WHOLE_EGG, x + eggX - 2, y + eggY - 2);
      } else if (i !== 1) {
        drawPicture(context, OPEN_EGG, x + eggX - 2, y + eggY - 1);
      }
    }
  },
} satisfies FlatDefinition;
