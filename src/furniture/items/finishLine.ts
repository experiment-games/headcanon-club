import { fillPolygon } from '../../drawing/pixels';
import type { FlatDefinition } from '../definition';

const SQUARES = 4;

export default {
  name: 'Finish line',
  category: 'sport',
  searchWords: 'start race checkered floor run',
  width: 1,
  depth: 1,
  isFlat: true,
  draw({ context, toScreen, fill }) {
    fill(0, '#fffdf6');

    for (let i = 0; i < SQUARES * SQUARES; i++) {
      const x = (i % SQUARES) / SQUARES;
      const y = Math.floor(i / SQUARES) / SQUARES;

      if ((i + Math.floor(i / SQUARES)) % 2) {
        const end = 1 / SQUARES;
        const corners = [toScreen(x, y), toScreen(x + end, y), toScreen(x + end, y + end), toScreen(x, y + end)];
        fillPolygon(context, corners, '#2a2740');
      }
    }
  },
} satisfies FlatDefinition;
