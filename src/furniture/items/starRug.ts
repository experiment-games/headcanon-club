import type { FloorSurface } from '../../drawing/floors';
import { createRandom } from '../../random';
import type { FlatDefinition } from '../definition';

const GOLD = '#ffc94d';

/** The stars are in rows with some disorder, or there would be groups of them and large empty parts. */
const STARS_PER_ROW = 5;
const MARGIN = 0.75;
const DISORDER = 0.32;

/** Draws a small star of a few pixels, which is the same from every side. */
function drawStar({ context, toScreen }: FloorSurface, x: number, y: number, isLarge: boolean): void {
  const [left, top] = toScreen(x, y).map(Math.round);
  context.fillStyle = isLarge ? GOLD : '#f1e3c8';
  context.fillRect(left, top, 1, 1);

  if (isLarge) {
    context.fillRect(left - 2, top, 5, 1);
    context.fillRect(left, top - 1, 1, 3);
  }
}

export default {
  name: 'Star rug',
  category: 'decoration',
  searchWords: 'carpet floor night sky magic',
  unlockPrice: 15,
  width: 4,
  depth: 4,
  isFlat: true,
  draw(floor) {
    const { width, depth } = floor;
    const random = createRandom(5);
    floor.fill(0.06, '#b98a2f');
    floor.fill(0.12, GOLD);
    floor.fill(0.2, '#3b2f73');
    floor.fill(0.42, GOLD);
    floor.fill(0.47, '#4a3d8c');

    for (let i = 0; i < STARS_PER_ROW ** 2; i++) {
      const getPlace = (step: number, length: number) =>
        MARGIN + (step / (STARS_PER_ROW - 1)) * (length - MARGIN * 2) + (random() - 0.5) * DISORDER;

      const x = getPlace(i % STARS_PER_ROW, width);
      const y = getPlace(Math.floor(i / STARS_PER_ROW), depth);
      drawStar(floor, x, y, i % 2 === 0);
    }
  },
} satisfies FlatDefinition;
