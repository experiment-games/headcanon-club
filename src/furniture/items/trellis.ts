import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { shadeWall, type WallSurface } from '../../drawing/walls';
import { createRandom } from '../../random';
import type { WallDefinition } from '../definition';

const BOTTOM = 14;
const TOP = 66;
const DEPTH = 2;
const LEAF_COUNT = 150;
const BLOSSOM_COUNT = 17;

/** Draws roses that climb up, with most leaves at the sides and the top. */
function drawTrellis(wall: WallSurface): void {
  const { context, side, toScreen, fill } = wall;
  const wood = shadeWall(side, '#e9dcc3');
  const random = createRandom(12);

  for (let across = 0.12; across < DEPTH; across += 0.35) {
    fill(across, across + 0.08, BOTTOM, TOP, wood);
  }

  for (let height = BOTTOM + 4; height < TOP; height += 8) {
    fill(0.08, DEPTH - 0.08, height, height + 1.5, shadeColour(wood, -0.1));
  }

  for (let i = 0; i < LEAF_COUNT; i++) {
    const height = BOTTOM + (1 - random() ** 1.5) * (TOP - BOTTOM - 2);
    const isAtTop = height > TOP - 14;
    const fromSide = isAtTop ? random() : random() ** 2 * 0.42;
    const across = 0.12 + (random() < 0.5 ? fromSide : 1 - fromSide) * (DEPTH - 0.24);
    const [x, y] = toScreen(across, height).map(Math.round);
    const colour = shadeWall(side, mixColours(shadeColour(COLOURS.leaf, -0.2), COLOURS.lightLeaf, random()));
    context.fillStyle = shadeColour(colour, -0.3);
    context.fillRect(x - 1, y, 3, 2);
    context.fillStyle = colour;
    context.fillRect(x - 1, y - 1, 3, 2);
  }

  for (let i = 0; i < BLOSSOM_COUNT; i++) {
    const height = BOTTOM + 10 + random() * (TOP - BOTTOM - 13);
    const isAtTop = height > TOP - 13;
    const fromSide = isAtTop ? random() : random() * 0.2;
    const across = 0.16 + (random() < 0.5 ? fromSide : 1 - fromSide) * (DEPTH - 0.32);
    const [x, y] = toScreen(across, height).map(Math.round);
    context.fillStyle = shadeWall(side, i % 3 ? '#f2637e' : '#f7a8c4');
    context.fillRect(x - 1, y - 1, 3, 3);
    context.fillStyle = shadeWall(side, '#ffd3dd');
    context.fillRect(x, y - 1, 1, 1);
  }
}

export default {
  name: 'Rose trellis',
  category: 'garden',
  searchWords: 'climbing plant flower wall',
  unlockPrice: 10,
  isOnWall: true,
  width: 0,
  depth: DEPTH,
  bottom: BOTTOM,
  top: TOP,
  draw: drawTrellis,
} satisfies WallDefinition;
