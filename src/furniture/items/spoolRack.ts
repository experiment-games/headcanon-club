import { shadeColour } from '../../drawing/colour';
import { addHangingRope } from '../beamShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';

const WOOD = '#c98a4f';
const SHELVES = [10, 31];
const SPOOL_HEIGHT = 13;
const LOOSE = '#5ec8ff';

/** The colours of the wire on every shelf, from the bottom one up. */
const WIRES = [
  ['#ff9f43', LOOSE, '#6cc873'],
  ['#ffc94d', '#ee5a8a', '#2fa59a'],
];

/** A spool that stands upright: wire between two discs of pale wood. */
function addSpool({ startShape, addCylinder }: ShapeBuilder, y: number, bottom: number, colour: string): void {
  const top = bottom + SPOOL_HEIGHT;
  startShape();
  addCylinder(0.5, y, 0.25, bottom, bottom + 2, INVENTOR.cream);
  startShape();
  addCylinder(0.5, y, 0.2, bottom + 2, top - 2, colour);

  // The turns of the wire
  for (let z = bottom + 4; z < top - 3; z += 3) {
    addCylinder(0.5, y, 0.205, z, z + 1, shadeColour(colour, -0.18));
  }

  startShape();
  addCylinder(0.5, y, 0.25, top - 2, top, INVENTOR.cream);
  startShape();
  addCylinder(0.5, y, 0.07, top, top + 0.5, INVENTOR.darkBrass);
}

export default {
  name: 'Rack with wire',
  category: 'scenery',
  searchWords: 'spool wire spark',
  givesThing: 'spool',
  width: 1,
  depth: 2,
  build(shapes) {
    const { startShape, addBox, addBall } = shapes;

    for (const y of [0.03, 1.89]) {
      startShape();
      addBox(0.14, y, 0, 0.86, y + 0.08, SHELVES[1] + 9, INVENTOR.iron, { taper: [0.1, 0] });
      startShape();
      addBox(0.3, y - 0.01, SHELVES[1] + 9, 0.7, y + 0.09, SHELVES[1] + 12, INVENTOR.brass, { bevel: 0.03 });
    }

    SHELVES.forEach((shelf, row) => {
      startShape();
      addBox(0.18, 0.08, shelf - 3, 0.82, 1.92, shelf, WOOD, { bevel: 0.02 });
      WIRES[row].forEach((colour, i) => addSpool(shapes, 0.42 + i * 0.58, shelf, colour));
    });

    // A loose end hangs from a spool down to the ground, where it curls
    const end = { x: 0.9, y: 1.26, z: 1 };
    startShape();
    addHangingRope(
      shapes,
      [
        { x: 0.7, y: 1, z: SHELVES[0] + 7 },
        { x: 0.86, y: 1.12, z: SHELVES[0] - 2 },
      ],
      0,
      0.05,
      LOOSE,
    );
    addHangingRope(shapes, [{ x: 0.86, y: 1.12, z: SHELVES[0] - 2 }, end], 2, 0.05, LOOSE);
    addBox(0.84, 1.22, 0, 0.96, 1.5, 1.2, LOOSE);
    startShape();
    addBall({ x: 0.9, y: 1.52, z: 1.4 }, { x: 0.06, y: 0.06, z: 1.4 }, INVENTOR.paleBrass);
  },
} satisfies SolidDefinition;
