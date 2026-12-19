import { shadeColour } from '../../drawing/colour';
import { drawLine, fillEllipse } from '../../drawing/pixels';
import { createRandom } from '../../random';
import type { FlatDefinition } from '../definition';

const STRAW = '#dcb35c';
const STALK_COUNT = 34;

export default {
  name: 'Straw nest',
  category: 'pets',
  searchWords: 'animal dragon bed sleep hay',
  width: 1,
  depth: 1,
  isFlat: true,
  isPetSpot: true,
  draw({ context, tile, toScreen }) {
    const [x, y] = toScreen(0.5, 0.5).map(Math.round);
    const random = createRandom(tile ? tile.x * 13 + tile.y * 29 : 3);
    fillEllipse(context, x, y + 1, 15, 6, shadeColour(STRAW, -0.5));
    fillEllipse(context, x, y - 1, 15, 6, shadeColour(STRAW, -0.15));
    fillEllipse(context, x, y, 10, 4, shadeColour(STRAW, -0.35));

    // Stalks that go around, more of them along the edge
    for (let i = 0; i < STALK_COUNT; i++) {
      const angle = (i / STALK_COUNT) * Math.PI * 2;
      const distance = 0.72 + random() * 0.3;
      const startX = x + Math.cos(angle) * 14 * distance;
      const startY = y - 1 + Math.sin(angle) * 5.5 * distance;
      const endX = startX - Math.sin(angle) * 5 + random() * 2 - 1;
      const endY = startY + Math.cos(angle) * 2 + random() * 2 - 1;
      drawLine(context, [startX, startY], [endX, endY], shadeColour(STRAW, random() * 0.5 - 0.2));
    }
  },
} satisfies FlatDefinition;
