import { DANCE_COLOURS } from '../../drawing/palette';
import { shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const IRON = '#3d3a5c';

/** Where the barrel turns around, and how far it is turned from pointing up to pointing to the front, in degrees. */
const HINGE = { x: 0.42, y: 0.5, z: 15 };
const AIM = -62;

/** Paper that is left from the last time. */
const LEFTOVERS = [
  { x: 0.86, y: 0.22 },
  { x: 0.94, y: 0.58 },
  { x: 0.8, y: 0.82 },
  { x: 0.9, y: 0.38 },
  { x: 0.72, y: 0.12 },
];

/** Only for parties: there has never been anything but confetti in it. */
export default {
  name: 'Confetti cannon',
  category: 'fun',
  searchWords: 'pirate ship party',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  interaction: {
    use: ({ throwConfetti }) => throwConfetti(),
  },
  build({ startShape, addBox, addCylinder, addBall, addMark, turnParts }) {
    // Cart on four wheels
    for (const y of [0.22, 0.68]) {
      startShape();
      addBox(0.12, y, 3, 0.74, y + 0.1, 12, COLOURS.wood, { taper: [0.06, 0] });
    }

    for (const x of [0.22, 0.62]) {
      startShape();
      addBox(x - 0.04, 0.1, 2, x + 0.04, 0.9, 5, COLOURS.darkWood);

      for (const y of [0.12, 0.82]) {
        startShape();
        addBox(x - 0.1, y, 0, x + 0.1, y + 0.07, 7, shadeColour(COLOURS.wood, 0.15), { chamfer: 0.02 });
        addMark({ x, y: y > 0.5 ? y + 0.07 : y, z: 3.5 }, 1, 1, COLOURS.mustard);
      }
    }

    turnParts(HINGE, { forward: AIM }, () => {
      startShape();
      addCylinder(HINGE.x, HINGE.y, 0.2, HINGE.z - 7, HINGE.z + 3, IRON, { taper: 0.02 });
      addCylinder(HINGE.x, HINGE.y, 0.18, HINGE.z + 3, HINGE.z + 14, IRON, { taper: 0.03 });

      for (const z of [HINGE.z - 4, HINGE.z + 5]) {
        startShape();
        addCylinder(HINGE.x, HINGE.y, 0.205, z, z + 2, COLOURS.coral);
      }

      startShape();
      addCylinder(HINGE.x, HINGE.y, 0.19, HINGE.z + 13, HINGE.z + 16, COLOURS.mustard);
      startShape();
      addCylinder(HINGE.x, HINGE.y, 0.12, HINGE.z + 16, HINGE.z + 16.3, '#1b1730');
      startShape();
      addBall({ x: HINGE.x, y: HINGE.y, z: HINGE.z - 8 }, { x: 0.07, y: 0.07, z: 1.6 }, COLOURS.mustard);
    });

    LEFTOVERS.forEach(({ x, y }, i) => {
      startShape();
      addBox(x - 0.03, y - 0.03, 0, x + 0.03, y + 0.03, 0.5, DANCE_COLOURS[i % DANCE_COLOURS.length]);
    });
  },
} satisfies SolidDefinition;
