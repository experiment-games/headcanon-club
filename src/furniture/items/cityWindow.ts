import { mixColours, shadeColour } from '../../drawing/colour';
import { shadeWall, type WallSurface } from '../../drawing/walls';
import { createRandom } from '../../random';
import { NEON, pickWindowColour } from '../cityShape';
import type { WallDefinition } from '../definition';

// A wide window high above the night city. It is always evening there, so the view never changes.

/** Across in tiles from the left edge of the item, height in pixels above the floor. */
const GLASS = { left: 0.2, right: 3.3, bottom: 20, top: 70 };

const FRAME = '#23213d';
const SKY = ['#8a3f74', '#4a2a6b', '#2a2258', '#151640'];

/** The width of a pixel along a wall, in tiles. */
const PIXEL = 1 / 16;

/** The rows of towers, from far away to close by. */
const ROWS = [
  { seed: 5, colour: '#4a2f6e', width: 5, lowest: 22, highest: 38, isLit: false },
  { seed: 17, colour: '#2e2857', width: 8, lowest: 12, highest: 30, isLit: true },
  { seed: 41, colour: '#1b1838', width: 11, lowest: 4, highest: 17, isLit: true },
];

/** The slats of a blind that is pulled up, in pixels below the top of the glass. */
const SLATS = [0, 3, 6, 9];

function fillPixels(
  wall: WallSurface,
  column: number,
  width: number,
  bottom: number,
  top: number,
  colour: string,
): void {
  const columnCount = Math.round((GLASS.right - GLASS.left) / PIXEL);
  const [start, end] = [Math.max(0, column), Math.min(columnCount, column + width)];

  if (start < end) {
    wall.fill(GLASS.left + start * PIXEL, GLASS.left + end * PIXEL, bottom, Math.min(top, GLASS.top), colour);
  }
}

function drawTowers(wall: WallSurface): void {
  const columnCount = Math.round((GLASS.right - GLASS.left) / PIXEL);

  for (const { seed, colour, width, lowest, highest, isLit } of ROWS) {
    const random = createRandom(seed + wall.start * 20 + (wall.side === 'left' ? 700 : 0));

    for (let left = -Math.floor(random() * width); left < columnCount;) {
      const towerWidth = width + Math.floor(random() * 4);
      const roof = GLASS.bottom + lowest + Math.floor(random() * (highest - lowest));
      const tone = shadeColour(colour, random() * 0.16 - 0.08);
      fillPixels(wall, left, towerWidth, GLASS.bottom, roof, tone);

      if (random() < 0.4) {
        const mast = left + Math.floor(towerWidth / 2);
        fillPixels(wall, mast, 1, roof, roof + 6, tone);
        fillPixels(wall, mast, 1, roof + 6, roof + 7, NEON.pink);
      }

      for (let z = GLASS.bottom + 2; isLit && z < roof - 3; z += 4) {
        for (let x = left + 1; x < left + towerWidth - 1; x += 3) {
          fillPixels(wall, x, 1, z, z + 2, mixColours(pickWindowColour(random), tone, 0.15));
        }
      }

      left += towerWidth;
    }
  }
}

export default {
  name: 'City window',
  category: 'scenery',
  isOnWall: true,
  width: 0,
  depth: 3.5,
  bottom: GLASS.bottom - 4,
  top: GLASS.top + 3,
  glass: GLASS,
  getLight: () => ({ z: 30, radius: 78, colour: NEON.violet, intensity: 0.7 }),
  draw(wall) {
    const frame = shadeWall(wall.side, FRAME);
    const { left, right, bottom, top } = GLASS;
    wall.fill(left - 0.14, right + 0.14, bottom - 2, top + 3, frame);
    wall.fill(left - 0.2, right + 0.2, bottom - 4, bottom - 2, shadeColour(frame, 0.2));

    SKY.forEach((colour, i) => {
      const height = (top - bottom) / SKY.length;
      wall.fill(left, right, bottom + i * height, bottom + (i + 1) * height, colour);
    });

    drawTowers(wall);

    for (const drop of SLATS) {
      wall.fill(left, right, top - drop - 2, top - drop, shadeColour(frame, 0.34));
    }

    // Bars between the panes
    for (const share of [1 / 3, 2 / 3]) {
      const middle = left + (right - left) * share;
      wall.fill(middle - PIXEL, middle + PIXEL, bottom, top, frame);
    }
  },
} satisfies WallDefinition;
