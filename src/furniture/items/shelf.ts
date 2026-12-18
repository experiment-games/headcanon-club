import { COLOURS } from '../../drawing/palette';
import { createRandom } from '../../random';
import type { SolidDefinition } from '../definition';

export default {
  name: 'Bookshelf',
  category: 'work',
  searchWords: 'bookcase reading library',
  width: 1,
  depth: 1,
  build({ addBox }) {
    addBox(0.06, 0.08, 0, 0.12, 0.92, 40, COLOURS.darkWood);
    addBox(0.12, 0.08, 0, 0.5, 0.14, 40, COLOURS.wood);
    addBox(0.12, 0.86, 0, 0.5, 0.92, 40, COLOURS.wood);

    for (const z of [0, 13, 26, 38]) {
      addBox(0.12, 0.14, z, 0.5, 0.86, z + 2, COLOURS.wood);
    }

    const random = createRandom(7);
    const bookColours = [COLOURS.coral, COLOURS.teal, COLOURS.mustard, COLOURS.plum, COLOURS.navy, COLOURS.cream];

    for (const z of [2, 15, 28]) {
      let y = 0.16;

      while (y < 0.78) {
        const thickness = 0.07 + random() * 0.07;
        const height = 6 + Math.floor(random() * 4);
        const isGap = random() <= 0.18;

        if (!isGap) {
          const colour = bookColours[Math.floor(random() * bookColours.length)];
          addBox(0.2, y, z, 0.44, Math.min(0.84, y + thickness), z + height, colour);
        }

        y += thickness + 0.01;
      }
    }
  },
} satisfies SolidDefinition;
