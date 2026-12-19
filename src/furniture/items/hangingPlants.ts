import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { shadeWall, type WallSurface } from '../../drawing/walls';
import { createRandom } from '../../random';
import type { WallDefinition } from '../definition';

const BOTTOM = 34;
const TOP = 66;
const SHELF = 54;

/** Leaves per plant. The first ones are on top of the pot, and the rest hangs down on both sides of it. */
const LEAF_COUNT = 28;
const TUFT_LEAF_COUNT = 10;

const POTS = [
  { middle: 0.42, colour: COLOURS.coral, length: 18 },
  { middle: 1, colour: '#fffdf6', length: 10 },
  { middle: 1.58, colour: COLOURS.mustard, length: 18 },
];

function drawLeaves(wall: WallSurface, middle: number, length: number, random: () => number): void {
  const { context, toScreen } = wall;

  for (let i = 0; i < LEAF_COUNT; i++) {
    const isHanging = i >= TUFT_LEAF_COUNT;
    const side = i % 2 ? 1 : -1;
    const across = middle + (isHanging ? side * (0.2 + random() * 0.07) : (random() - 0.5) * 0.4);
    const height = isHanging ? SHELF + 9 - random() * length : SHELF + 9 + random() * 3;
    const [x, y] = toScreen(across, height).map(Math.round);
    const leaf = shadeWall(wall.side, mixColours(COLOURS.leaf, COLOURS.lightLeaf, random()));
    context.fillStyle = shadeColour(leaf, -0.32);
    context.fillRect(x, y + 1, 2, 1);
    context.fillStyle = leaf;
    context.fillRect(x, y, 2, 1);
  }
}

function drawHangingPlants(wall: WallSurface): void {
  const { side, fill } = wall;
  const random = createRandom(3);
  const wood = shadeWall(side, COLOURS.wood);

  // Brackets and shelf
  for (const across of [0.2, 1.72]) {
    fill(across, across + 0.08, SHELF - 6, SHELF, shadeColour(wood, -0.4));
  }

  fill(0.06, 1.94, SHELF - 1, SHELF + 2, wood);
  fill(0.06, 1.94, SHELF + 1, SHELF + 2, shadeColour(wood, 0.25));
  fill(0.06, 1.94, SHELF - 2, SHELF - 1, shadeColour(wood, -0.45));

  for (const { middle, colour, length } of POTS) {
    const pot = shadeWall(side, colour);
    fill(middle - 0.14, middle + 0.14, SHELF + 2, SHELF + 7, pot);
    fill(middle + 0.05, middle + 0.14, SHELF + 2, SHELF + 6, shadeColour(pot, -0.18));
    fill(middle - 0.18, middle + 0.18, SHELF + 6, SHELF + 8, shadeColour(pot, 0.2));
    drawLeaves(wall, middle, length, random);
  }
}

export default {
  name: 'Hanging plants',
  category: 'garden',
  searchWords: 'shelf ivy wall',
  isOnWall: true,
  width: 0,
  depth: 2,
  bottom: BOTTOM,
  top: TOP,
  draw: drawHangingPlants,
} satisfies WallDefinition;
