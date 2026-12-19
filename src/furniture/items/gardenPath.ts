import { shadeColour } from '../../drawing/colour';
import { fillEllipse } from '../../drawing/pixels';
import { createRandom } from '../../random';
import type { FlatDefinition } from '../definition';

const GRAVEL = '#d8c7a3';
const STONE = '#a7a5b8';
const PEBBLE_COUNT = 9;

/** The middle of every stone in tiles, and its size in pixels. */
const STONES = [
  { x: 0.27, y: 0.27, radiusX: 5, radiusY: 2 },
  { x: 0.76, y: 0.24, radiusX: 4, radiusY: 2 },
  { x: 0.24, y: 0.76, radiusX: 4, radiusY: 2 },
  { x: 0.73, y: 0.73, radiusX: 5, radiusY: 2 },
];

export default {
  name: 'Garden path',
  category: 'garden',
  searchWords: 'stone floor road rug',
  width: 1,
  depth: 1,
  isFlat: true,
  draw({ context, tile, toScreen, fill }) {
    const random = createRandom(tile ? tile.x * 53 + tile.y * 17 + 9 : 9);
    fill(0, GRAVEL);

    for (let i = 0; i < PEBBLE_COUNT; i++) {
      const [x, y] = toScreen(0.08 + random() * 0.84, 0.08 + random() * 0.84).map(Math.round);
      context.fillStyle = shadeColour(GRAVEL, random() < 0.5 ? -0.18 : 0.3);
      context.fillRect(x, y, 1, 1);
    }

    for (const { x, y, radiusX, radiusY } of STONES) {
      const [screenX, screenY] = toScreen(x, y).map(Math.round);
      const colour = shadeColour(STONE, random() * 0.24 - 0.08);
      fillEllipse(context, screenX, screenY + 1, radiusX, radiusY, shadeColour(STONE, -0.38));
      fillEllipse(context, screenX, screenY, radiusX, radiusY, colour);
      fillEllipse(context, screenX - 1, screenY - 1, radiusX - 2, 1, shadeColour(colour, 0.18));
    }
  },
} satisfies FlatDefinition;
