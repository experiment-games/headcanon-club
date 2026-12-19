import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const DOOR_COLOURS = [COLOURS.coral, COLOURS.mustard, COLOURS.teal, '#5c8fd6'];

/** In tiles. */
const DOOR_WIDTH = 0.45;

export default {
  name: 'Lockers',
  category: 'sport',
  searchWords: 'cupboard storage school changing',
  width: 1,
  depth: 2,
  build({ startShape, addBox, addMark }) {
    startShape();
    addBox(0.12, 0.08, 0, 0.6, 1.92, 3, COLOURS.dark);
    startShape();
    addBox(0.1, 0.05, 3, 0.62, 1.95, 46, COLOURS.navy, { bevel: 0.025 });

    DOOR_COLOURS.forEach((colour, i) => {
      const start = 0.1 + i * DOOR_WIDTH;
      const middle = start + DOOR_WIDTH / 2;
      startShape();
      addBox(0.62, start + 0.02, 5, 0.66, start + DOOR_WIDTH - 0.02, 43, colour);

      // Slits for air, a handle and a name plate without a name
      for (const z of [37, 39, 41]) {
        addMark({ x: 0.66, y: middle, z }, 3, 1, shadeColour(colour, -0.4));
      }

      addMark({ x: 0.66, y: middle, z: 32 }, 3, 2, '#fffdf6');
      addMark({ x: 0.66, y: start + 0.1, z: 23 }, 1, 4, shadeColour(colour, -0.45));
    });

    // Forgotten ball and a folded towel on top
    startShape();
    addBox(0.2, 1.22, 46, 0.52, 1.7, 48, '#fffdf6', { chamfer: 0.03 });
    startShape();
    addBox(0.22, 1.25, 48, 0.5, 1.67, 50, '#8fd3e8', { chamfer: 0.03, bevel: 0.03 });
  },
} satisfies SolidDefinition;
