import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { FRUIT_COLOURS } from '../blenderContents';
import { addCounter, BAMBOO } from '../counterShape';
import { addCrate } from '../crateShape';
import type { SolidDefinition } from '../definition';

/** How the berries lie: rows of them, and a smaller heap on top. */
const ROWS = [
  { z: 22, from: 0.25, step: 0.16, columns: 4, rows: 4 },
  { z: 25, from: 0.33, step: 0.16, columns: 3, rows: 3 },
];

export default {
  name: 'Blueberries',
  category: 'work',
  searchWords: 'juice bar fruit blue drink pirate',
  width: 1,
  depth: 1,
  isCounter: true,
  build(shapes) {
    const { startShape, addBall, addBox, addMark } = shapes;
    addCounter(shapes, BAMBOO);
    addCrate(shapes);

    for (const { z, from, step, columns, rows } of ROWS) {
      for (let i = 0; i < columns * rows; i++) {
        const x = from - 0.02 + (i % columns) * step * 0.88;
        const y = from + Math.floor(i / columns) * step;
        startShape();
        addBall({ x, y, z }, { x: 0.09, y: 0.09, z: 2.4 }, shadeColour(FRUIT_COLOURS.blueberry, (i % 3) * 0.08 - 0.1));
        addMark({ x: x + 0.03, y, z: z + 2 }, 1, 1, shadeColour(FRUIT_COLOURS.blueberry, -0.45));
      }
    }

    // A twig with leaves
    startShape();
    addBox(0.5, 0.46, 27, 0.56, 0.7, 28, COLOURS.leaf);
  },
} satisfies SolidDefinition;
