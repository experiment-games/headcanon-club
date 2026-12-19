import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const TOP = 18;
const COCONUT = '#7a4a2c';

export default {
  name: 'Barrel table',
  category: 'tables',
  searchWords: 'pirate ship wood coconut',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  build({ startShape, addCylinder, addBall, addBox, turnParts }) {
    startShape();
    addCylinder(0.5, 0.5, 0.27, 0, 8, COLOURS.wood, { taper: -0.05 });
    addCylinder(0.5, 0.5, 0.32, 8, 15, COLOURS.wood, { taper: 0.04 });

    for (const z of [2, 11]) {
      startShape();
      addCylinder(0.5, 0.5, 0.325, z, z + 2, COLOURS.metal);
    }

    startShape();
    addCylinder(0.5, 0.5, 0.46, 15, TOP, shadeColour(COLOURS.wood, 0.12), { bevel: 0.03 });

    // A drink out of a coconut, with a straw and a little umbrella
    startShape();
    addBall({ x: 0.62, y: 0.4, z: TOP + 3 }, { x: 0.12, y: 0.12, z: 4 }, COCONUT, { minZ: TOP, maxZ: TOP + 5 });
    addCylinder(0.62, 0.4, 0.09, TOP + 5, TOP + 5.3, '#fffdf6');
    turnParts({ x: 0.62, y: 0.4, z: TOP + 4 }, { forward: 16, sideways: 10 }, () => {
      startShape();
      addBox(0.605, 0.385, TOP + 4, 0.635, 0.415, TOP + 13, COLOURS.coral);
    });
    startShape();
    addCylinder(0.55, 0.46, 0.1, TOP + 9, TOP + 12, COLOURS.teal, { taper: 0.09 });

    // A starfish
    for (let i = 0; i < 5; i++) {
      turnParts({ x: 0.38, y: 0.66, z: TOP }, { twist: i * 72 }, () => {
        addBox(0.38, 0.625, TOP, 0.5, 0.695, TOP + 1, '#f2876b', { taper: [0.02, 0.02] });
      });
    }
  },
} satisfies SolidDefinition;
