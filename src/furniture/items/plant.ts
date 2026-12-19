import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const LEAF_COUNT = 9;

/** The golden angle, which keeps leaves from growing right above each other. */
const LEAF_TURN = Math.PI * (3 - Math.sqrt(5));

export default {
  name: 'Monstera',
  category: 'decoration',
  searchWords: 'plant green leaf',
  width: 1,
  depth: 1,
  build({ startShape, addCylinder, addLeaf }) {
    startShape();
    addCylinder(0.5, 0.5, 0.17, 0, 9, COLOURS.pot, { taper: -0.06 });
    startShape();
    addCylinder(0.5, 0.5, 0.26, 9, 11, shadeColour(COLOURS.pot, 0.08));
    startShape();
    addCylinder(0.5, 0.5, 0.21, 11, 11.5, COLOURS.dark);
    startShape();
    addCylinder(0.5, 0.5, 0.04, 11, 22, shadeColour(COLOURS.leaf, -0.3));

    // Leaves that go around the stem. The higher ones are lighter and stand more upright.
    for (let i = 0; i < LEAF_COUNT; i++) {
      const height = i / (LEAF_COUNT - 1);
      const angle = i * LEAF_TURN;
      const length = 0.58 - height * 0.34;
      const stem = { x: 0.5, y: 0.5, z: 13 + height * 10 };
      const tip = {
        x: 0.5 + Math.cos(angle) * length,
        y: 0.5 + Math.sin(angle) * length,
        z: 14 + height * 22,
      };
      startShape();
      addLeaf(stem, tip, 0.44 - height * 0.08, mixColours(shadeColour(COLOURS.leaf, -0.12), COLOURS.lightLeaf, height));
    }
  },
} satisfies SolidDefinition;
