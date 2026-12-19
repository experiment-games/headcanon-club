import { shadeColour } from '../../drawing/colour';
import { drawLine } from '../../drawing/pixels';
import type { FlatDefinition } from '../definition';

const MAT = '#4a86d8';
const FOLDS = [0.5, 1, 1.5];

export default {
  name: 'Gym mat',
  category: 'sport',
  searchWords: 'yoga stretch floor rug',
  width: 1,
  depth: 2,
  isFlat: true,
  draw({ context, width, toScreen, fill }) {
    fill(0.05, shadeColour(MAT, -0.4));
    fill(0.08, shadeColour(MAT, 0.28));
    fill(0.13, MAT);

    // Folds go across the short side.
    for (const fold of FOLDS) {
      const [start, end] =
        width === 1 ? [toScreen(0.1, fold), toScreen(0.9, fold)] : [toScreen(fold, 0.1), toScreen(fold, 0.9)];
      drawLine(context, start, end, shadeColour(MAT, -0.22));
    }
  },
} satisfies FlatDefinition;
