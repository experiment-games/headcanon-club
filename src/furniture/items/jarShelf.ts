import { mixColours } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import { INGREDIENT_IDS, INGREDIENTS } from '../../magic/ingredients';
import type { SolidDefinition } from '../definition';

const BOARDS = [0, 13, 26];
const JARS_PER_BOARD = 3;
const JAR_PLACES = [0.28, 0.5, 0.72];
const COLOURS_OF_JARS = INGREDIENT_IDS.map((id) => INGREDIENTS[id].colour);

export default {
  name: 'Jar shelf',
  category: 'decoration',
  searchWords: 'magic bottles cupboard kitchen castle',
  unlockPrice: 10,
  width: 1,
  depth: 1,
  build({ startShape, addBox, addCylinder, addMark }) {
    startShape();
    addBox(0.06, 0.08, 0, 0.12, 0.92, 39, COLOURS.darkWood);

    for (const z of BOARDS) {
      startShape();
      addBox(0.12, 0.14, z, 0.49, 0.86, z + 2, COLOURS.wood);
    }

    for (const y of [0.08, 0.86]) {
      startShape();
      addBox(0.08, y, 0, 0.51, y + 0.06, 39, COLOURS.wood);
    }

    startShape();
    addBox(0.04, 0.05, 39, 0.54, 0.95, 42, COLOURS.wood, { bevel: 0.025 });

    BOARDS.forEach((z, board) => {
      JAR_PLACES.forEach((y, i) => {
        const colour = COLOURS_OF_JARS[(board * JARS_PER_BOARD + i) % COLOURS_OF_JARS.length];
        startShape();
        addCylinder(0.33, y, 0.095, z + 2, z + 8, colour);
        addCylinder(0.33, y, 0.06, z + 8, z + 10, COLOURS.cream);
        addMark({ x: 0.42, y, z: z + 5 }, 1, 3, mixColours(colour, '#ffffff', 0.7));
      });
    });
  },
} satisfies SolidDefinition;
