import { addPole } from '../beamShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';

const DRUM = { x: 0.43, y: 0.5, radius: 0.36, bottom: 9, top: 37 };
const OIL = '#4a3526';

/** A drop of oil on a label, for who can't read. The side is 1 for the front and -1 for the back. */
function addLabel({ startShape, addBox, addMark }: ShapeBuilder, side: number): void {
  const x = DRUM.x + side * DRUM.radius;
  const surface = x + side * 0.03;
  startShape();
  addBox(Math.min(x, surface), DRUM.y - 0.17, 17, Math.max(x, surface), DRUM.y + 0.17, 30, INVENTOR.cream);
  addMark({ x: surface, y: DRUM.y, z: 27 }, 1, 2, OIL);
  addMark({ x: surface, y: DRUM.y, z: 24.5 }, 3, 3, OIL);
  addMark({ x: surface, y: DRUM.y, z: 22 }, 5, 3, OIL);
  addMark({ x: surface, y: DRUM.y, z: 20 }, 3, 1, OIL);
}

export default {
  name: 'Oil barrel',
  category: 'work',
  searchWords: 'robot kennel tap can',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addBox, addCylinder, addMark } = shapes;
    const { x, y, radius, bottom, top } = DRUM;

    // A stand of beams
    for (const beam of [0.14, 0.64]) {
      startShape();
      addBox(0.08, beam, 0, 0.8, beam + 0.22, bottom - 3, '#8a5230');
    }

    startShape();
    addBox(0.05, 0.1, bottom - 3, 0.82, 0.9, bottom, '#c98a4f', { chamfer: 0.04 });

    startShape();
    addCylinder(x, y, radius, bottom, top, INVENTOR.teal, { bevel: 0.03 });

    for (const z of [bottom, (bottom + top) / 2 - 1.5, top - 3]) {
      startShape();
      addCylinder(x, y, radius + 0.02, z, z + 3, INVENTOR.brass);
    }

    startShape();
    addCylinder(x, y, radius - 0.06, top, top + 0.6, '#27867d');
    addLabel(shapes, 1);
    addLabel(shapes, -1);

    // The tap, with a drop that hangs on it
    const tap = x + radius;
    startShape();
    addBox(tap, y - 0.05, 12, tap + 0.14, y + 0.05, 15, INVENTOR.paleBrass);
    addBox(tap + 0.07, y - 0.05, 9.5, tap + 0.15, y + 0.05, 15, INVENTOR.paleBrass);
    startShape();
    addBox(tap + 0.03, y - 0.12, 15, tap + 0.11, y + 0.12, 17, INVENTOR.red);
    addMark({ x: tap + 0.11, y, z: 8 }, 1, 2, OIL);

    // A can under the tap
    const can = { x: 0.89, y };
    startShape();
    addCylinder(can.x, can.y, 0.1, 0, 6, INVENTOR.copper);
    addCylinder(can.x, can.y, 0.105, 0, 1.4, INVENTOR.rust);
    startShape();
    addCylinder(can.x, can.y, 0.08, 6, 6.5, OIL);

    // An oil can with a long spout and a funnel on the lid
    const oiler = { x: 0.36, y: 0.36 };
    startShape();
    addCylinder(oiler.x, oiler.y, 0.11, top, top + 5, INVENTOR.red, { bevel: 0.03 });
    addCylinder(oiler.x, oiler.y, 0.09, top + 5, top + 7, INVENTOR.red, { taper: 0.05 });
    startShape();
    addPole(
      shapes,
      [
        { ...oiler, z: top + 6 },
        { x: oiler.x + 0.26, y: oiler.y - 0.16, z: top + 9.5 },
      ],
      0.028,
      INVENTOR.paleBrass,
    );
    startShape();
    addCylinder(0.5, 0.68, 0.04, top, top + 3, INVENTOR.brass);
    addCylinder(0.5, 0.68, 0.04, top + 3, top + 8, INVENTOR.brass, { taper: -0.1 });
    startShape();
    addCylinder(0.5, 0.68, 0.11, top + 8, top + 8.4, INVENTOR.darkBrass);
  },
} satisfies SolidDefinition;
