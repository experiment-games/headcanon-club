import { shadeColour } from '../../drawing/colour';
import { createRandom } from '../../random';
import type { SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';

const COLOURS = ['#c98a4f', '#b9733f', '#2fa59a', '#d97a4a', '#e0a63c', '#a3abc4'];
const LENGTH = 3;
const BOARD_COUNT = 11;

/** Put together from whatever was left over: boards, sheets of metal, and a cog. */
export default {
  name: 'Fence of the yard',
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: LENGTH,
  build(shapes) {
    const { startShape, addBox, addMark } = shapes;
    const random = createRandom(7);
    const step = LENGTH / BOARD_COUNT;

    for (const z of [12, 34]) {
      startShape();
      addBox(0.3, 0, z, 0.36, LENGTH, z + 4, '#8a5230');
    }

    for (let i = 0; i < BOARD_COUNT; i++) {
      const colour = COLOURS[Math.floor(random() * COLOURS.length)];
      const height = 44 + Math.floor(random() * 10);
      startShape();
      addBox(0.36, i * step + 0.01, 0, 0.44, (i + 1) * step - 0.01, height, colour, { taper: [0, 0.015] });

      for (const z of [14, 36]) {
        addMark({ x: 0.44, y: (i + 0.5) * step, z }, 1, 1, shadeColour(colour, -0.35));
      }
    }

    // A sheet of metal over a hole
    startShape();
    addBox(0.44, 0.55, 8, 0.47, 1.25, 30, INVENTOR.steel);

    for (const y of [0.63, 1.17]) {
      for (const z of [10, 28]) {
        addMark({ x: 0.47, y, z }, 1, 1, INVENTOR.darkIron);
      }
    }

    addCog(
      shapes,
      { x: 0.48, y: 2.2, z: 26 },
      { radius: 0.42, thickness: 0.08, toothCount: 9, colour: INVENTOR.copper, angle: 12 },
    );
  },
} satisfies SolidDefinition;
