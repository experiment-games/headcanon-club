import { fillPolygon } from '../../drawing/pixels';
import type { Vector } from '../../types';
import type { FlatDefinition } from '../definition';

const STRIPES = 5;

/** White stripes to walk over, from one side of the road to the other. */
export default {
  name: 'Crossing',
  category: 'scenery',
  width: 3,
  depth: 2,
  isFlat: true,
  draw({ context, toScreen, width, depth }) {
    const isWide = width > depth;
    const length = isWide ? width : depth;
    const across = isWide ? depth : width;

    for (let i = 0; i < STRIPES; i++) {
      const start = ((i + 0.25) / STRIPES) * length;
      const end = ((i + 0.75) / STRIPES) * length;
      const corners: Vector[] = [
        [start, 0.12],
        [end, 0.12],
        [end, across - 0.12],
        [start, across - 0.12],
      ];
      fillPolygon(
        context,
        corners.map(([along, side]) => (isWide ? toScreen(along, side) : toScreen(side, along))),
        'rgba(226, 226, 244, 0.72)',
      );
    }
  },
} satisfies FlatDefinition;
