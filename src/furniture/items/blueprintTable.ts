import { shadeColour } from '../../drawing/colour';
import { addPole } from '../beamShape';
import type { SolidDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';
import { addLegs } from '../legShape';
import { addRing } from '../ringShape';

const PAPER = '#3f6fc4';
const LINE = '#dff0ff';
const WOOD = '#c98a4f';
const DARK_WOOD = '#8a5230';
const RULER = '#ffc94d';

export default {
  name: 'Drawing table',
  category: 'tables',
  searchWords: 'desk plan blueprint inventor workshop paper',
  width: 1,
  depth: 2,
  build(shapes) {
    const { startShape, addBox, addBall, addCylinder, turnParts } = shapes;
    addLegs(
      shapes,
      { minX: 0.12, minY: 0.12, maxX: 0.88, maxY: 1.88 },
      { height: 17, thickness: 0.1, colour: DARK_WOOD },
    );
    startShape();
    addBox(0.14, 0.2, 6, 0.86, 1.8, 7.4, DARK_WOOD);

    // Plans that are rolled up, on the shelf under the table
    for (const [x, colour] of [
      [0.36, PAPER],
      [0.62, INVENTOR.cream],
    ] as const) {
      const roll = { x, y: 1, z: 10 };
      turnParts(roll, { sideways: 90 }, () => {
        startShape();
        addCylinder(roll.x, roll.y, 0.11, roll.z - 12, roll.z + 12, colour);
        startShape();
        addCylinder(roll.x, roll.y, 0.115, roll.z - 2, roll.z + 2, INVENTOR.red);
      });
    }

    startShape();
    addBox(0.06, 0.06, 17, 0.94, 1.94, 20, WOOD, { chamfer: 0.03, bevel: 0.03 });

    // A plan of a cog with its sizes, with one corner that curls up
    startShape();
    addBox(0.14, 0.26, 20, 0.88, 1.5, 20.6, PAPER);
    addBox(0.14, 0.26, 20.6, 0.24, 0.36, 21.6, shadeColour(PAPER, 0.3));
    addRing(shapes, { x: 0.5, y: 0.78, z: 20.6 }, { radius: 0.24, thickness: 0.055, height: 0.6, segments: 10 }, LINE);

    for (const twist of [0, 45, 90, 135]) {
      turnParts({ x: 0.5, y: 0.78, z: 20.6 }, { twist }, () => addBox(0.2, 0.75, 20.6, 0.8, 0.81, 21.2, LINE));
    }

    addCylinder(0.5, 0.78, 0.1, 20.6, 21.3, PAPER);
    addCylinder(0.5, 0.78, 0.045, 21.3, 21.5, LINE);
    addBox(0.2, 1.2, 20.6, 0.8, 1.25, 21.2, LINE);
    addBox(0.2, 1.14, 20.6, 0.25, 1.31, 21.2, LINE);
    addBox(0.75, 1.14, 20.6, 0.8, 1.31, 21.2, LINE);
    addBox(0.3, 1.36, 20.6, 0.56, 1.41, 21.2, LINE);

    // A ruler with a corner, and a cog that keeps the paper down
    startShape();
    addBox(0.62, 1.28, 20.6, 0.84, 1.46, 21.4, RULER, { taper: [0.1, 0] });
    startShape();
    addCylinder(0.76, 0.38, 0.1, 20.6, 22.4, INVENTOR.brass);
    addCylinder(0.76, 0.38, 0.04, 22.4, 23, INVENTOR.darkBrass);

    // A pot with pencils, and a lamp that bends over the plan
    startShape();
    addCylinder(0.32, 1.72, 0.11, 20, 26, INVENTOR.teal, { taper: -0.02 });

    for (const [x, y, colour] of [
      [0.28, 1.68, '#ee5a5a'],
      [0.37, 1.7, '#ffc94d'],
      [0.32, 1.77, '#5ec8ff'],
    ] as const) {
      startShape();
      addBox(x - 0.025, y - 0.025, 26, x + 0.025, y + 0.025, 31, colour);
    }

    startShape();
    addCylinder(0.7, 1.7, 0.12, 20, 22, INVENTOR.darkIron, { bevel: 0.03 });
    startShape();
    addPole(
      shapes,
      [
        { x: 0.7, y: 1.7, z: 22 },
        { x: 0.7, y: 1.8, z: 34 },
      ],
      0.03,
      INVENTOR.brass,
    );
    addPole(
      shapes,
      [
        { x: 0.7, y: 1.8, z: 34 },
        { x: 0.66, y: 1.5, z: 40 },
      ],
      0.03,
      INVENTOR.brass,
    );
    startShape();
    addBall({ x: 0.7, y: 1.8, z: 34 }, { x: 0.05, y: 0.05, z: 1.4 }, INVENTOR.darkBrass);
    startShape();
    addCylinder(0.66, 1.46, 0.07, 37, 41, INVENTOR.red, { taper: -0.07 });
    startShape();
    addCylinder(0.66, 1.46, 0.1, 36.4, 37, INVENTOR.lampOn, { isGlowing: true });
  },
} satisfies SolidDefinition;
