import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { shadeWall, type WallSurface } from '../../drawing/walls';
import type { WallDefinition } from '../definition';

interface Portrait {
  background: string;
  /** The colours of the letters in the rows. A dot is the background. */
  colours: Record<string, string>;
  rows: string[];
}

const PORTRAITS: Portrait[] = [
  {
    background: '#9ad4d6',
    colours: { f: '#ee9a4a', l: '#fff3e0', k: '#2a2740', p: '#f08bb8' },
    rows: [
      'f.......f',
      'ff.....ff',
      'fffffffff',
      'fffffffff',
      'fkfffffkf',
      'fkfffffkf',
      'fflllllff',
      'ffllpllff',
      '.fllllff.',
    ],
  },
  {
    background: '#f3c6cf',
    colours: { f: '#c98a55', l: '#fff3e0', k: '#2a2740', e: '#7a4630' },
    rows: [
      '..fffff..',
      'efffffffe',
      'eefffffee',
      'eekfffkee',
      'eekfffkee',
      'e.flllf.e',
      'e.lkkkl.e',
      '..llkll..',
      '...lll...',
    ],
  },
  {
    background: '#bfe0a8',
    colours: { f: '#e9e4ef', l: '#ffffff', k: '#2a2740', p: '#f08bb8' },
    rows: [
      '.ff...ff.',
      '.fp...pf.',
      '.fp...pf.',
      '.fffffff.',
      '.fffffff.',
      '.fkfffkf.',
      '.fflllff.',
      '.fllplff.',
      '..fllff..',
    ],
  },
];

function drawPortrait({ context, side, toScreen, fill }: WallSurface, left: number, portrait: Portrait): void {
  const right = left + 0.84;
  const frame = shadeWall(side, COLOURS.darkWood);
  fill(left, right, 44, 65, shadeColour(frame, -0.45));
  fill(left + 0.04, right - 0.04, 45, 64, frame);
  fill(left + 0.04, right - 0.04, 63, 64, shadeColour(frame, 0.28));
  fill(left + 0.11, right - 0.11, 47, 62, shadeWall(side, portrait.background));

  // The animal is drawn column by column, so that it slants along with the wall.
  const columnCount = portrait.rows[0].length;
  const [firstX] = toScreen((left + right) / 2, 0).map(Math.round);

  for (let column = 0; column < columnCount; column++) {
    const step = column - Math.floor(columnCount / 2);
    const [, top] = toScreen((left + right) / 2 + step / 16, 59).map(Math.round);

    portrait.rows.forEach((row, i) => {
      const colour = portrait.colours[row[column]];

      if (colour) {
        context.fillStyle = shadeWall(side, colour);
        context.fillRect(firstX + step, top + i, 1, 1);
      }
    });
  }
}

export default {
  name: 'Pet portraits',
  category: 'pets',
  searchWords: 'animal painting picture cat dog rabbit wall',
  unlockPrice: 10,
  isOnWall: true,
  width: 0,
  depth: 3,
  bottom: 44,
  top: 65,
  draw(wall) {
    PORTRAITS.forEach((portrait, i) => drawPortrait(wall, 0.08 + i, portrait));
  },
} satisfies WallDefinition;
