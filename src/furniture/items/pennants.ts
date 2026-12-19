import { shadeColour } from '../../drawing/colour';
import { fillPolygon } from '../../drawing/pixels';
import type { WallSurface } from '../../drawing/walls';
import type { WallDefinition } from '../definition';

const BANNERS = [
  { colour: '#e4503f', emblem: '#ffc94d' },
  { colour: '#3f7fd0', emblem: '#fffdf6' },
  { colour: '#2fa59a', emblem: '#ffc94d' },
];

const TOP = 66;
const BOTTOM = 42;

/** The rows of a star, with a 1 for every pixel. */
const STAR = ['0001000', '0001000', '1111111', '0111110', '0011100', '0110110', '1100011'];

function drawStar({ context, toScreen }: WallSurface, across: number, colour: string): void {
  const [middleX, middleY] = toScreen(across, 56).map(Math.round);
  context.fillStyle = colour;

  STAR.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === '1') {
        context.fillRect(middleX - 3 + x, middleY - 3 + y, 1, 1);
      }
    });
  });
}

function drawPennants(wall: WallSurface): void {
  const { context, toScreen, fill } = wall;

  BANNERS.forEach(({ colour, emblem }, i) => {
    const left = 0.14 + i * 0.94;
    const right = left + 0.84;
    const middle = (left + right) / 2;
    const dark = shadeColour(colour, -0.35);

    // Cloth that ends in a point, with a darker hem
    fill(left, right, BOTTOM + 7, TOP, dark);
    fillPolygon(context, [toScreen(left, BOTTOM + 7), toScreen(right, BOTTOM + 7), toScreen(middle, BOTTOM)], dark);
    fill(left + 0.07, right - 0.07, BOTTOM + 8, TOP, colour);
    fillPolygon(
      context,
      [toScreen(left + 0.07, BOTTOM + 8), toScreen(right - 0.07, BOTTOM + 8), toScreen(middle, BOTTOM + 2)],
      colour,
    );
    fill(left + 0.07, left + 0.2, BOTTOM + 8, TOP, shadeColour(colour, 0.16));
    drawStar(wall, middle, emblem);
  });

  // Wooden rod
  fill(0.04, 2.96, TOP - 1, TOP + 1, '#8a5230');
  fill(0.04, 2.96, TOP, TOP + 1, '#c98a55');
}

export default {
  name: 'Team banners',
  category: 'sport',
  searchWords: 'flag pennant star wall',
  isOnWall: true,
  width: 0,
  depth: 3,
  bottom: BOTTOM,
  top: TOP + 1,
  draw: drawPennants,
} satisfies WallDefinition;
