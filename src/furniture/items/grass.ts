import { shadeColour } from '../../drawing/colour';
import { createRandom } from '../../random';
import type { FlatDefinition } from '../definition';

const GRASS = '#6fb35c';
const FLOWER_COLOURS = ['#fffdf6', '#ffd84a', '#f7a8c4'];
const BLADE_COUNT = 13;

export default {
  name: 'Grass',
  category: 'garden',
  searchWords: 'lawn floor green rug',
  width: 1,
  depth: 1,
  isFlat: true,
  draw({ context, tile, toScreen, fill }) {
    // Every tile has its own blades, which are always in the same place.
    const random = createRandom(tile ? tile.x * 31 + tile.y * 97 + 5 : 5);
    fill(0, GRASS);

    for (let i = 0; i < BLADE_COUNT; i++) {
      const [x, y] = toScreen(0.08 + random() * 0.84, 0.08 + random() * 0.84).map(Math.round);
      context.fillStyle = shadeColour(GRASS, random() < 0.5 ? -0.2 : 0.2);
      context.fillRect(x, y - 1, 1, 2);
    }

    if (random() < 0.45) {
      const [x, y] = toScreen(0.2 + random() * 0.6, 0.2 + random() * 0.6).map(Math.round);
      context.fillStyle = FLOWER_COLOURS[Math.floor(random() * FLOWER_COLOURS.length)];
      context.fillRect(x - 1, y, 3, 1);
      context.fillRect(x, y - 1, 1, 3);
    }
  },
} satisfies FlatDefinition;
