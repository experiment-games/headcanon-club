import { shadeColour } from '../../drawing/colour';
import type { Point3D } from '../../types';
import { addPole } from '../beamShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';
import { addRing } from '../ringShape';
import { addSpring } from '../springShape';

const HEAP = '#6b5f7a';
const TYRE = '#3b3a5a';

/** A wheel of a cart that lies flat around a point, to be turned upright. */
function addWheel(shapes: ShapeBuilder, centre: Point3D, radius: number): void {
  const { startShape, addBox, addCylinder, turnParts } = shapes;
  const { x, y, z } = centre;
  startShape();
  addRing(shapes, { x, y, z: z - 2 }, { radius, thickness: 0.1, height: 4, segments: 12 }, TYRE);
  startShape();

  for (const twist of [0, 60, 120]) {
    turnParts(centre, { twist }, () =>
      addBox(x - radius + 0.06, y - 0.035, z - 1, x + radius - 0.06, y + 0.035, z + 1, '#c98a4f'),
    );
  }

  startShape();
  addCylinder(x, y, 0.1, z - 2.4, z + 2.4, INVENTOR.brass);
}

/** A horn of an old record player, which sticks out of the heap. */
function addHorn({ startShape, addCylinder, turnParts }: ShapeBuilder, foot: Point3D): void {
  const { x, y, z } = foot;

  turnParts(foot, { forward: -12, sideways: -46 }, () => {
    startShape();
    addCylinder(x, y, 0.05, z, z + 7, INVENTOR.darkBrass);
    addCylinder(x, y, 0.06, z + 7, z + 13, INVENTOR.brass, { taper: -0.08 });
    addCylinder(x, y, 0.14, z + 13, z + 19, INVENTOR.brass, { taper: -0.2 });
    startShape();
    addCylinder(x, y, 0.36, z + 19, z + 20, INVENTOR.paleBrass);
    startShape();
    addCylinder(x, y, 0.27, z + 20, z + 20.4, INVENTOR.darkBrass);
    startShape();
    addCylinder(x, y, 0.1, z + 20.4, z + 20.8, shadeColour(INVENTOR.darkBrass, -0.4));
  });
}

/** The arm of an old robot, which seems to wave. */
function addRobotArm(shapes: ShapeBuilder, shoulder: Point3D): void {
  const { startShape, addBall, addBox, turnParts } = shapes;
  const elbow = { x: shoulder.x + 0.12, y: shoulder.y - 0.2, z: shoulder.z + 15 };
  const wrist = { x: elbow.x + 0.1, y: elbow.y + 0.3, z: elbow.z + 13 };
  startShape();
  addPole(shapes, [shoulder, elbow], 0.1, INVENTOR.steel);
  startShape();
  addPole(shapes, [elbow, wrist], 0.08, INVENTOR.steel);
  startShape();
  addBall(elbow, { x: 0.13, y: 0.13, z: 2.6 }, INVENTOR.red);
  startShape();
  addBall(wrist, { x: 0.1, y: 0.1, z: 2 }, INVENTOR.darkIron);

  // Two fingers that are open
  for (const sideways of [-28, 28]) {
    turnParts(wrist, { sideways }, () => {
      startShape();
      addBox(wrist.x - 0.05, wrist.y - 0.04, wrist.z + 1, wrist.x + 0.05, wrist.y + 0.04, wrist.z + 8, INVENTOR.red, {
        taper: [0, 0.015],
      });
    });
  }
}

export default {
  name: 'Heap of parts',
  category: 'scenery',
  width: 2,
  depth: 2,
  build(shapes) {
    const { startShape, addBox, addBall, addCylinder, addMark, turnParts } = shapes;

    startShape();
    addBall({ x: 0.92, y: 0.98, z: 0 }, { x: 0.8, y: 0.84, z: 15 }, HEAP, { minZ: 0 });
    startShape();
    addBall({ x: 1.4, y: 1.45, z: 0 }, { x: 0.46, y: 0.44, z: 8 }, shadeColour(HEAP, -0.12), { minZ: 0 });
    startShape();
    addBall({ x: 1.45, y: 0.5, z: 0 }, { x: 0.4, y: 0.36, z: 7 }, shadeColour(HEAP, 0.1), { minZ: 0 });

    // A wheel leans against the back
    const wheel = { x: 0.4, y: 0.95, z: 22 };
    turnParts(wheel, { forward: 72, twist: 12 }, () => addWheel(shapes, wheel, 0.52));

    // A boiler with a round window, on its side
    const boiler = { x: 0.82, y: 1.46, z: 9 };
    turnParts(boiler, { sideways: 78, twist: -30 }, () => {
      startShape();
      addCylinder(boiler.x, boiler.y, 0.3, boiler.z - 9, boiler.z + 9, INVENTOR.teal, { bevel: 0.04 });
      startShape();
      addCylinder(boiler.x, boiler.y, 0.315, boiler.z - 6, boiler.z - 4, INVENTOR.brass);
      addCylinder(boiler.x, boiler.y, 0.315, boiler.z + 4, boiler.z + 6, INVENTOR.brass);
      startShape();
      addCylinder(boiler.x, boiler.y, 0.2, boiler.z + 9, boiler.z + 10, INVENTOR.darkIron);
    });

    addHorn(shapes, { x: 0.7, y: 1.0, z: 13 });
    addRobotArm(shapes, { x: 1.2, y: 0.42, z: 5 });

    // A large cog that sank into the heap, and a small one in front of it
    turnParts({ x: 1.6, y: 1.0, z: 0 }, { forward: 12, twist: -10 }, () =>
      addCog(
        shapes,
        { x: 1.6, y: 1.0, z: 10 },
        { radius: 0.4, thickness: 0.12, toothCount: 9, colour: INVENTOR.brass, angle: 14 },
      ),
    );
    turnParts({ x: 1.82, y: 0.62, z: 0 }, { forward: 20, twist: 30 }, () =>
      addCog(
        shapes,
        { x: 1.82, y: 0.62, z: 4 },
        { radius: 0.2, thickness: 0.1, toothCount: 7, colour: INVENTOR.copper, angle: 5 },
      ),
    );

    // A dented sheet with rivets at the back
    turnParts({ x: 0.2, y: 0.42, z: 0 }, { forward: -24, twist: 14 }, () => {
      startShape();
      addBox(0.16, 0.14, 0, 0.22, 0.7, 17, INVENTOR.rust);

      for (const y of [0.22, 0.62]) {
        for (const z of [4, 13]) {
          addMark({ x: 0.16, y, z }, 1, 1, INVENTOR.paleBrass);
        }
      }
    });

    addSpring(shapes, { x: 1.3, y: 1.78, z: 0 }, { radius: 0.13, height: 16, coils: 4, colour: '#c9d2e6' });

    // A bucket without a bottom, upside down
    startShape();
    addCylinder(1.66, 1.6, 0.21, 0, 11, INVENTOR.steel, { taper: 0.06 });
    addCylinder(1.66, 1.6, 0.22, 0, 2, shadeColour(INVENTOR.steel, -0.2));
    startShape();
    addCylinder(1.66, 1.6, 0.11, 11, 11.5, INVENTOR.darkIron);
    addMark({ x: 1.87, y: 1.6, z: 6 }, 2, 2, INVENTOR.red);

    // A bent pipe, and nuts and bolts that rolled off
    const bend = { x: 0.42, y: 1.78, z: 14 };
    startShape();
    addPole(shapes, [{ x: 0.42, y: 1.78, z: 0 }, bend], 0.09, INVENTOR.copper);
    addPole(shapes, [bend, { x: 0.74, y: 1.9, z: 18 }], 0.09, INVENTOR.copper);
    addBall(bend, { x: 0.11, y: 0.11, z: 2.2 }, INVENTOR.copper);
    startShape();
    addBall({ x: 0.75, y: 1.9, z: 18 }, { x: 0.07, y: 0.07, z: 1.6 }, INVENTOR.darkIron);

    for (const [x, y, colour] of [
      [1.9, 1.2, INVENTOR.paleBrass],
      [1.32, 1.92, INVENTOR.red],
      [1.9, 0.3, INVENTOR.steel],
      [0.9, 1.92, INVENTOR.brass],
    ] as const) {
      startShape();
      addBox(x - 0.06, y - 0.06, 0, x + 0.06, y + 0.06, 2, colour, { chamfer: 0.03 });
    }
  },
} satisfies SolidDefinition;
