import { shadeColour } from '../../drawing/colour';
import type { WallSurface } from '../../drawing/walls';
import type { WallDefinition } from '../definition';

const ROPE = '#e3cd9d';
const BOTTOM = 36;
const TOP = 68;
const WIDTH = 2;

/** The width of a pixel along a wall, in tiles. */
const PIXEL = 1 / 16;

/** From one knot to the next along the net: in pixels, and as high as it is wide. */
const MESH = 8;

/** How far the net hangs down between the two nails, in pixels. */
function getSag(across: number): number {
  return Math.round(Math.sin((across / WIDTH) * Math.PI) * 5);
}

/** What was caught in it, as pixels from its top left corner. */
const FINDS = [
  { across: 0.34, top: 55, colour: '#f2876b', rows: ['..#..', '..#..', '#####', '.###.', '#...#'] },
  { across: 1.34, top: 58, colour: '#f7a8c4', rows: ['.###.', '#####', '#####', '.###.', '..#..'] },
  { across: 0.94, top: 47, colour: '#8fd3e8', rows: ['.###.', '#####', '.###.'] },
  { across: 1.58, top: 47, colour: '#fff3d9', rows: ['.##.', '####', '.##.'] },
];

function drawPixel(wall: WallSurface, pixel: number, height: number, colour: string, length = 1): void {
  const left = pixel * PIXEL;
  wall.fill(left, left + PIXEL, height - length, height, colour);
}

export default {
  name: 'Fishing net',
  category: 'walls',
  searchWords: 'pirate beach shells starfish sea',
  foundAt: 'treasure',
  isOnWall: true,
  width: 0,
  depth: WIDTH,
  bottom: BOTTOM - 5,
  top: TOP + 2,
  draw(wall) {
    const pixelCount = WIDTH / PIXEL;
    const rope = shadeColour(ROPE, -0.18);

    // Ropes that go up in the same direction as the wall are steep on the screen, and need longer pixels.
    const steepness = wall.side === 'left' ? 1 : -1;

    for (let pixel = 1; pixel < pixelCount - 1; pixel++) {
      const sag = getSag(pixel * PIXEL);

      // Two sets of slanted ropes that cross each other
      for (let height = BOTTOM - sag + 1; height < TOP - sag; height++) {
        if ((height - pixel * steepness + MESH * 20) % MESH === 0) {
          drawPixel(wall, pixel, height, rope, 2);
        } else if ((height + pixel * steepness + MESH * 20) % MESH === 0) {
          drawPixel(wall, pixel, height, rope);
        }
      }

      drawPixel(wall, pixel, TOP - sag, ROPE);
      drawPixel(wall, pixel, TOP - 1 - sag, shadeColour(ROPE, -0.25));
      drawPixel(wall, pixel, BOTTOM - sag, ROPE);
    }

    for (const nail of [1, pixelCount - 3]) {
      wall.fill(nail * PIXEL, (nail + 2) * PIXEL, TOP - 2, TOP + 1, '#8d96b3');
    }

    for (const { across, top, colour, rows } of FINDS) {
      rows.forEach((row, rowIndex) => {
        [...row].forEach((letter, i) => {
          if (letter === '#') {
            const height = top - getSag(across) - rowIndex;
            drawPixel(wall, Math.round(across / PIXEL) + i, height, rowIndex ? colour : shadeColour(colour, 0.25));
          }
        });
      });
    }
  },
} satisfies WallDefinition;
