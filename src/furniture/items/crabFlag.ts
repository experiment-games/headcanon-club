import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { WallDefinition } from '../definition';

const CLOTH = '#2f376b';
const BOTTOM = 38;
const TOP = 66;

/** The width of a pixel along a wall, in tiles. */
const PIXEL = 1 / 16;

/** The flag of the friendliest pirates: a crab with a big grin. */
const CRAB = [
  'cc.......cc',
  'c.c.....c.c',
  'cc..w.w..cc',
  '.c..k.k..c.',
  '.cccccccccc',
  '..ccccccc..',
  '.cckccckcc.',
  'c.ckwwwkc.c',
  '.c.ckkkc.c.',
  'c.c.....c.c',
];
const CRAB_COLOURS: Record<string, string> = { c: '#f2765b', w: '#fffdf6', k: '#1b1730' };

export default {
  name: 'Crab flag',
  category: 'walls',
  searchWords: 'pirate ship banner',
  foundAt: 'treasure',
  isOnWall: true,
  width: 0,
  depth: 2,
  bottom: BOTTOM - 4,
  top: TOP + 4,
  draw(wall) {
    wall.fill(0.08, 1.92, TOP, TOP + 3, COLOURS.darkWood);
    wall.fill(0.08, 1.92, TOP + 2, TOP + 3, COLOURS.wood);

    // The lower edge is frayed.
    for (let i = 0; i < 26; i++) {
      const left = 0.19 + i * PIXEL;
      const fray = [0, 1, 0, 2, 1, 3][i % 6];
      wall.fill(left, left + PIXEL, BOTTOM - fray, TOP, i % 8 > 5 ? shadeColour(CLOTH, -0.12) : CLOTH);
    }

    CRAB.forEach((row, rowIndex) => {
      [...row].forEach((letter, i) => {
        if (CRAB_COLOURS[letter]) {
          // Every pixel of the crab is two high and one and a half wide.
          const left = 1 - (row.length / 2 - i) * PIXEL * 1.8;
          const top = TOP - 4 - rowIndex * 2;
          wall.fill(left, left + PIXEL * 1.8, top - 2, top, CRAB_COLOURS[letter]);
        }
      });
    });
  },
} satisfies WallDefinition;
