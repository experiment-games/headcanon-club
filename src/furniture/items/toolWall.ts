import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { WallSurface } from '../../drawing/walls';
import type { WallDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';

const BOTTOM = 26;
const HEIGHT = 28;
const BOARD = '#c79a68';
const WOOD = '#8a5230';

/** The width of a pixel along a wall, in tiles. */
const PIXEL = 1 / 16;

/** The colours of the letters in the pictures of the tools. */
const PAINT: Record<string, string> = {
  s: INVENTOR.steel,
  l: '#dfe5f4',
  w: '#c98a4f',
  d: WOOD,
  b: INVENTOR.brass,
  p: INVENTOR.paleBrass,
  r: INVENTOR.red,
  t: INVENTOR.teal,
  i: INVENTOR.darkIron,
};

/** Tools on a board, each on its own hook: how many pixels they are from its left and top, and their pixels. */
const TOOLS = [
  {
    left: 2,
    top: 3,
    rows: [
      '.lllll.',
      'sssssss',
      'sssssss',
      '..www..',
      '..www..',
      '..www..',
      '..www..',
      '..www..',
      '..www..',
      '..www..',
      '..www..',
      '..ddd..',
    ],
  },
  {
    left: 10,
    top: 2,
    rows: [
      'p...p',
      'b...b',
      'bb.bb',
      '.bbb.',
      '..b..',
      '..b..',
      '..b..',
      '..b..',
      '..b..',
      '..b..',
      '.bbb.',
      '.b.b.',
      '.bbb.',
    ],
  },
  {
    left: 16,
    top: 3,
    rows: [
      '.rrrr.',
      'rr..rr',
      'rr..rr',
      '.rrrr.',
      '.lssss',
      '.lssss',
      '..lsss',
      '.llsss',
      '..lsss',
      '.lllss',
      '...lss',
      '..llls',
      '....ls',
      '...lll',
    ],
  },
  {
    left: 24,
    top: 2,
    rows: ['.ttt.', '.ttt.', '.ttt.', '.ttt.', '.ttt.', '..i..', '..s..', '..s..', '..s..', '..s..', '..s..', '..l..'],
  },
  {
    left: 23,
    top: 17,
    rows: ['..p.p..', '.ppppp.', 'ppp.ppp', '.pp.pp.', 'ppp.ppp', '.ppppp.', '..p.p..'],
  },
  {
    left: 3,
    top: 18,
    rows: ['bbbbbbbbbbbbbbbb', 'bbbbbblllbbbbbbb', 'bbbbbbbbbbbbbbbb'],
  },
];

/** Paints a pixel of the board, counted from its left and its top. */
function drawPixel(wall: WallSurface, left: number, top: number, colour: string): void {
  wall.fill(left * PIXEL, (left + 1) * PIXEL, BOTTOM + HEIGHT - top - 1, BOTTOM + HEIGHT - top, colour);
}

export default {
  name: 'Wall of tools',
  category: 'walls',
  searchWords: 'workshop hammer wrench board',
  width: 0,
  depth: 2,
  isOnWall: true,
  bottom: BOTTOM,
  top: BOTTOM + HEIGHT,
  draw(wall) {
    wall.fill(0.03, 1.97, BOTTOM, BOTTOM + HEIGHT, COLOURS.dark);
    wall.fill(0.09, 1.91, BOTTOM + 1, BOTTOM + HEIGHT - 1, WOOD);
    wall.fill(0.15, 1.85, BOTTOM + 2, BOTTOM + HEIGHT - 2, BOARD);

    // The holes that the hooks go in
    for (let left = 4; left < 30; left += 3) {
      for (let top = 4; top < HEIGHT - 3; top += 4) {
        drawPixel(wall, left, top, shadeColour(BOARD, -0.14));
      }
    }

    for (const { left, top, rows } of TOOLS) {
      // Every tool has its shape painted on the board, so that it is clear where it goes
      rows.forEach((row, rowIndex) => {
        [...row].forEach((letter, i) => {
          if (letter !== '.') {
            drawPixel(wall, left + i + 1, top + rowIndex + 1, shadeColour(BOARD, -0.38));
          }
        });
      });

      rows.forEach((row, rowIndex) => {
        [...row].forEach((letter, i) => {
          if (letter !== '.') {
            drawPixel(wall, left + i, top + rowIndex, PAINT[letter]);
          }
        });
      });
    }
  },
} satisfies WallDefinition;
