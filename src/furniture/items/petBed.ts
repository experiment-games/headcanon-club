import { shadeColour } from '../../drawing/colour';
import { fillEllipse } from '../../drawing/pixels';
import type { FlatDefinition } from '../definition';

const FABRICS = ['#7b8fd6', '#e8827a', '#5fb8a8', '#b58ad0'];
const CUSHION = '#f7ecd6';

export default {
  name: 'Pet bed',
  category: 'pets',
  searchWords: 'animal cat dog basket sleep cushion',
  width: 1,
  depth: 1,
  isFlat: true,
  isPetSpot: true,
  draw({ context, tile, toScreen }) {
    const [x, y] = toScreen(0.5, 0.5).map(Math.round);
    const fabric = FABRICS[tile ? (tile.x + tile.y * 3) % FABRICS.length : 0];

    // A thick edge around a cushion, which is lower
    fillEllipse(context, x, y + 1, 15, 6, shadeColour(fabric, -0.55));
    fillEllipse(context, x, y, 14, 6, shadeColour(fabric, -0.28));
    fillEllipse(context, x, y - 1, 14, 6, fabric);
    fillEllipse(context, x, y - 2, 12, 5, shadeColour(fabric, 0.2));
    fillEllipse(context, x, y - 1, 11, 4, shadeColour(fabric, -0.35));
    fillEllipse(context, x, y, 10, 4, CUSHION);
    fillEllipse(context, x - 1, y - 1, 7, 2, '#fffaf0');
  },
} satisfies FlatDefinition;
