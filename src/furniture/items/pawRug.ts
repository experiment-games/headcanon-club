import { fillEllipse } from '../../drawing/pixels';
import type { FlatDefinition } from '../definition';

const RUG = '#f3c7a0';
const EDGE = '#d98f6a';
const PAW = '#8a5230';

/** The toes, from left to right: how far they are from the middle, in pixels. */
const TOES = [
  [-15, -1],
  [-6, -6],
  [6, -6],
  [15, -1],
];

export default {
  name: 'Paw rug',
  category: 'pets',
  searchWords: 'animal carpet floor print',
  width: 2,
  depth: 2,
  isFlat: true,
  // The paw stands upright on the screen, so it is the same from every side.
  draw({ context, toScreen }) {
    const [x, y] = toScreen(1, 1).map(Math.round);
    fillEllipse(context, x, y, 30, 15, EDGE);
    fillEllipse(context, x, y, 28, 14, '#fff3e0');
    fillEllipse(context, x, y, 26, 13, RUG);
    fillEllipse(context, x, y + 4, 9, 5, PAW);

    for (const [stepX, stepY] of TOES) {
      fillEllipse(context, x + stepX, y + stepY, 4, 3, PAW);
    }
  },
} satisfies FlatDefinition;
