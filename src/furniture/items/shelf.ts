import { COLOURS } from '../../drawing/palette';
import { createRandom } from '../../random';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Bookshelf',
  category: 'work',
  searchWords: 'bookcase reading library',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addMark }) {
    startShape();
    addBox(0.06, 0.08, 0, 0.12, 0.92, 39, COLOURS.darkWood);

    for (const z of [0, 13, 26]) {
      startShape();
      addBox(0.12, 0.14, z, 0.49, 0.86, z + 2, COLOURS.wood);
    }

    for (const y of [0.08, 0.86]) {
      startShape();
      addBox(0.08, y, 0, 0.51, y + 0.06, 39, COLOURS.wood);
    }

    startShape();
    addBox(0.04, 0.05, 39, 0.54, 0.95, 42, COLOURS.wood, { bevel: 0.025 });

    const random = createRandom(7);
    const bookColours = [COLOURS.coral, COLOURS.teal, COLOURS.mustard, COLOURS.plum, COLOURS.navy, COLOURS.cream];

    for (const z of [2, 15, 28]) {
      let y = 0.16;

      while (y < 0.76) {
        const thickness = 0.09 + random() * 0.07;
        const height = 6 + Math.floor(random() * 4);
        const isGap = random() <= 0.18;

        if (!isGap) {
          const colour = bookColours[Math.floor(random() * bookColours.length)];
          const end = Math.min(0.85, y + thickness);
          startShape();
          addBox(0.2, y, z, 0.43, end, z + height, colour);
          addMark({ x: 0.43, y: (y + end) / 2, z: z + height - 1.5 }, 1, 1, '#fff0c8');
        }

        y += thickness;
      }
    }
  },
} satisfies SolidDefinition;
