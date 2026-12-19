import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';
import { addLegs } from '../legShape';

const TIN = '#7fb3c8';
const SOIL = '#5b3a2c';

const TOOLS: [y: number, colour: string][] = [
  [1.2, COLOURS.coral],
  [1.42, COLOURS.mustard],
  [1.64, COLOURS.teal],
];

const SMALL_POTS: [y: number, colour: string][] = [
  [0.34, COLOURS.teal],
  [0.6, COLOURS.mustard],
  [1.66, COLOURS.coral],
];

export default {
  name: 'Potting bench',
  category: 'garden',
  searchWords: 'table tools pots',
  width: 1,
  depth: 2,
  build(shapes) {
    const { startShape, addBox, addCylinder, addBall, addLeaf, addMark } = shapes;
    addLegs(
      shapes,
      { minX: 0.14, minY: 0.1, maxX: 0.78, maxY: 1.9 },
      { height: 16, thickness: 0.1, colour: COLOURS.darkWood },
    );

    // Lower shelf with a sack of soil and a watering can
    startShape();
    addBox(0.14, 0.14, 4, 0.76, 1.86, 6, COLOURS.wood);
    startShape();
    addBox(0.28, 0.3, 6, 0.68, 0.76, 13, '#d9b98a', { chamfer: 0.06, taper: 0.03 });
    addMark({ x: 0.67, y: 0.53, z: 9.5 }, 3, 3, COLOURS.leaf);
    startShape();
    addCylinder(0.5, 1.34, 0.14, 6, 12, TIN);
    addBox(0.46, 1.46, 9, 0.54, 1.66, 11, TIN);
    addBox(0.46, 1.6, 11, 0.54, 1.68, 13, TIN);

    // Top, with a board behind it for the tools
    startShape();
    addBox(0.1, 0.06, 16, 0.82, 1.94, 18, COLOURS.wood, { bevel: 0.02 });
    startShape();
    addBox(0.1, 0.08, 18, 0.16, 1.92, 36, shadeColour(COLOURS.wood, -0.08));
    startShape();
    addBox(0.08, 0.06, 36, 0.28, 1.94, 38, COLOURS.wood, { bevel: 0.02 });

    for (const [y, colour] of TOOLS) {
      startShape();
      addBox(0.16, y - 0.025, 23, 0.2, y + 0.025, 28, COLOURS.metal);
      addBox(0.16, y - 0.025, 28, 0.2, y + 0.025, 33, colour);
    }

    for (const [y, colour] of SMALL_POTS) {
      startShape();
      addCylinder(0.18, y, 0.07, 38, 42, colour, { taper: -0.02 });
    }

    // Young plant
    startShape();
    addCylinder(0.46, 0.36, 0.1, 18, 23, COLOURS.pot, { taper: -0.03 });

    for (let i = 0; i < 5; i++) {
      const angle = i * 1.26 + 0.3;
      const tip = { x: 0.46 + Math.cos(angle) * 0.2, y: 0.36 + Math.sin(angle) * 0.2, z: 28 + (i % 2) * 3 };
      startShape();
      addLeaf({ x: 0.46, y: 0.36, z: 23 }, tip, 0.15, i % 2 ? COLOURS.leaf : COLOURS.lightLeaf);
    }

    // Two empty pots in each other, and spilled soil
    startShape();
    addCylinder(0.4, 0.86, 0.09, 18, 22, COLOURS.pot, { taper: -0.025 });
    startShape();
    addCylinder(0.4, 0.86, 0.1, 22, 25, shadeColour(COLOURS.pot, 0.1), { taper: -0.025 });
    startShape();
    addBall({ x: 0.54, y: 1.4, z: 18 }, { x: 0.19, y: 0.27, z: 3 }, SOIL, { minZ: 18 });
  },
} satisfies SolidDefinition;
