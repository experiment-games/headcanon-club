import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';

const DRIFTWOOD = '#c7ad8c';
const CRACK = shadeColour(DRIFTWOOD, -0.22);
const RADIUS = 0.25;
const MIDDLE = { x: 0.48, y: 1, z: 5 };

/** Half as long as the log, in pixels of height, because it is made upright and then laid down. */
const HALF_LENGTH = 16;

/** What is left of its branches and roots: where they come out, and how they lean to the front and the side. */
const STUBS = [
  { x: 0.6, y: 0.62, forward: -55, sideways: -15, length: 7 },
  { x: 0.5, y: 1.8, forward: -40, sideways: -50, length: 8 },
  { x: 0.4, y: 1.8, forward: 45, sideways: -45, length: 6 },
  { x: 0.48, y: 1.82, forward: 0, sideways: -78, length: 5 },
];

/** Cracks in the side that is seen: where they are along the log, how high, and how long in pixels. */
const CRACKS = [
  { y: 0.5, z: 6, length: 4 },
  { y: 1.05, z: 4, length: 5 },
  { y: 1.4, z: 7, length: 3 },
];

export default {
  name: 'Driftwood seat',
  category: 'scenery',
  width: 1,
  depth: 2,
  seats: [
    [0, 0],
    [0, 1],
  ],
  seatHeight: 10,
  build({ startShape, addCylinder, addMark, turnParts }) {
    const { x, y, z } = MIDDLE;

    // The sea has worn it smooth. It is thicker towards its roots.
    turnParts(MIDDLE, { sideways: 90 }, () => {
      startShape();
      addCylinder(x, y, RADIUS + 0.02, z - HALF_LENGTH - 2, z - HALF_LENGTH + 4, DRIFTWOOD, { taper: 0.03 });
      addCylinder(x, y, RADIUS - 0.01, z - HALF_LENGTH + 4, z + HALF_LENGTH, DRIFTWOOD, { taper: 0.02 });

      for (const [end, radius] of [
        [z - HALF_LENGTH - 2.3, RADIUS - 0.04],
        [z + HALF_LENGTH, RADIUS - 0.09],
      ]) {
        startShape();
        addCylinder(x, y, radius, end, end + 0.3, shadeColour(DRIFTWOOD, 0.3));
        startShape();
        addCylinder(x, y, radius * 0.45, end - 0.1, end + 0.4, shadeColour(DRIFTWOOD, 0.05));
      }
    });

    for (const stub of STUBS) {
      const root = { x: stub.x, y: stub.y, z: 6 };
      turnParts(root, { forward: stub.forward, sideways: stub.sideways }, () => {
        startShape();
        addCylinder(root.x, root.y, 0.07, root.z, root.z + stub.length, shadeColour(DRIFTWOOD, -0.08), { taper: 0.03 });
      });
    }

    // Painted on a thin skin around the log, on both of its long sides
    startShape();
    turnParts(MIDDLE, { sideways: 90 }, () =>
      addCylinder(x, y, RADIUS - 0.005, z - HALF_LENGTH + 5, z + HALF_LENGTH - 1, DRIFTWOOD, { taper: 0.02 }),
    );

    for (const crack of CRACKS) {
      for (const side of [-1, 1]) {
        addMark({ x: x + side * (RADIUS - 0.03), y: crack.y, z: crack.z }, crack.length, 1, CRACK);
      }
    }
  },
} satisfies SolidDefinition;
