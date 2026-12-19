import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

/** The colours of the seed packets, and of the flower on them. The first three are in the back row. */
const PACKETS = [
  ['#fff3d6', '#f2637e'],
  ['#bfe6c8', '#ffc22e'],
  ['#d9d0ff', '#7a5ad8'],
  ['#ffd9c2', '#e4503f'],
  ['#fff3d6', '#5c8fd6'],
  ['#bfe6c8', '#f08bb8'],
];

const STRIPE_COUNT = 5;
const STRIPE_WIDTH = 0.92 / STRIPE_COUNT;

export default {
  name: 'Seed stand',
  category: 'garden',
  searchWords: 'flower shop market packet',
  width: 1,
  depth: 1,
  build({ startShape, addBox, addMark, addCylinder, turnParts }) {
    // Cabinet with a drawer
    startShape();
    addBox(0.14, 0.1, 0, 0.72, 0.9, 13, shadeColour(COLOURS.leaf, 0.06));
    startShape();
    addBox(0.72, 0.17, 4, 0.75, 0.83, 11, shadeColour(COLOURS.leaf, 0.22));
    addMark({ x: 0.75, y: 0.5, z: 7.5 }, 4, 2, COLOURS.cream);
    startShape();
    addBox(0.1, 0.06, 13, 0.8, 0.94, 15, COLOURS.wood, { bevel: 0.02 });

    // Two rows of packets, the back one on a step
    startShape();
    addBox(0.16, 0.12, 15, 0.4, 0.88, 21, COLOURS.darkWood);

    PACKETS.forEach(([paper, flower], i) => {
      const isInBack = i < 3;
      const x = isInBack ? 0.3 : 0.56;
      const y = 0.15 + (i % 3) * 0.245;
      const z = isInBack ? 21 : 15;
      startShape();
      addBox(x, y, z, x + 0.05, y + 0.2, z + 8, paper);
      addMark({ x: x + 0.05, y: y + 0.1, z: z + 4.5 }, 2, 2, flower);
    });

    startShape();
    addCylinder(0.7, 0.82, 0.05, 15, 18, COLOURS.pot, { taper: -0.015 });

    // Posts with a striped awning that slopes to the front
    for (const y of [0.1, 0.85]) {
      startShape();
      addBox(0.14, y, 15, 0.19, y + 0.05, 43, COLOURS.darkWood);
    }

    for (let i = 0; i < STRIPE_COUNT; i++) {
      const start = 0.04 + i * STRIPE_WIDTH;
      const colour = i % 2 ? '#fffdf6' : COLOURS.coral;
      startShape();
      turnParts({ x: 0.12, y: 0.5, z: 44 }, { forward: -20 }, () =>
        addBox(0.12, start, 42.5, 0.82, start + STRIPE_WIDTH, 44, colour),
      );
      addBox(0.74, start, 34.5, 0.78, start + STRIPE_WIDTH, 38, shadeColour(colour, -0.06));
    }
  },
} satisfies SolidDefinition;
