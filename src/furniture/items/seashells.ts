import { shadeColour } from '../../drawing/colour';
import type { FlatDefinition } from '../definition';

const SHADOW = 'rgba(91, 58, 32, 0.3)';

/**
 * What lies on the sand: where its middle is in tiles, and its pixels from the top down. A capital is a lighter pixel,
 * and a small letter a darker one.
 */
const FINDS = [
  { x: 0.3, y: 0.66, colour: '#f2876b', rows: ['..A..', '..a..', 'AaAaA', '.aaa.', 'aa.aa', 'A...A'] },
  { x: 0.72, y: 0.24, colour: '#fff8ec', rows: ['.AAA.', 'AaAaA', 'AaAaA', '.aAa.', '..a..'] },
  { x: 0.82, y: 0.72, colour: '#f7a8c4', rows: ['.AA.', 'AaaA', 'aAAa', '.aa.'] },
  { x: 0.44, y: 0.3, colour: '#b9d7e8', rows: ['AA', 'aa'] },
];

export default {
  name: 'Seashells',
  category: 'scenery',
  width: 1,
  depth: 1,
  isFlat: true,
  draw({ context, toScreen }) {
    for (const { x, y, colour, rows } of FINDS) {
      const [middleX, middleY] = toScreen(x, y).map(Math.round);
      const left = middleX - Math.floor(rows[0].length / 2);
      const top = middleY - Math.floor(rows.length / 2);
      context.fillStyle = SHADOW;
      context.fillRect(left + 1, top + rows.length, Math.max(1, rows[0].length - 2), 1);

      rows.forEach((row, rowIndex) => {
        [...row].forEach((letter, i) => {
          if (letter !== '.') {
            context.fillStyle = shadeColour(colour, letter === 'A' ? 0.12 : -0.14);
            context.fillRect(left + i, top + rowIndex, 1, 1);
          }
        });
      });
    }
  },
} satisfies FlatDefinition;
