import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addBulb, addCog, addFrontPlate, addGauge, addPipe, INVENTOR } from '../inventorShape';

// A machine that nobody knows the use of. Parts of it are always missing.

const FRAME_COUNT = 4;
const TOOTH_COUNT = 12;

function addBody(shapes: ShapeBuilder): void {
  const { startShape, addBox, addMark } = shapes;
  startShape();
  addBox(0.14, 0.1, 0, 1.8, 3.9, 5, INVENTOR.darkIron, { bevel: 0.03 });
  startShape();
  addBox(0.24, 0.25, 5, 1.6, 2.55, 48, INVENTOR.teal, { chamfer: 0.08, bevel: 0.06 });
  startShape();
  addBox(0.3, 2.55, 5, 1.5, 3.75, 34, INVENTOR.rust, { chamfer: 0.08, bevel: 0.05 });

  for (const z of [10, 42]) {
    startShape();
    addBox(0.2, 0.21, z, 1.64, 2.59, z + 3, INVENTOR.brass, { chamfer: 0.08 });

    for (let y = 0.5; y < 2.4; y += 0.36) {
      addMark({ x: 1.64, y, z: z + 1.5 }, 1, 1, INVENTOR.cream);
    }
  }
}

/** The hole where a part is missing, with the ends of its wires. */
function addHole({ startShape, addBox, addMark }: ShapeBuilder): void {
  startShape();
  addBox(1.6, 1.5, 16, 1.64, 2.35, 33, INVENTOR.brass);
  startShape();
  addBox(1.64, 1.57, 17.5, 1.66, 2.28, 31.5, '#1b1730');
  addMark({ x: 1.66, y: 1.72, z: 27 }, 4, 1, '#ee5a5a');
  addMark({ x: 1.66, y: 1.8, z: 26 }, 1, 2, '#ee5a5a');
  addMark({ x: 1.66, y: 2.12, z: 21 }, 4, 1, '#5ec8ff');
  addMark({ x: 1.66, y: 2.02, z: 22 }, 1, 2, '#5ec8ff');
}

export default {
  name: 'Odd machine',
  category: 'scenery',
  searchWords: 'broken cogs',
  width: 2,
  depth: 4,
  height: 98,
  useTile: [2, 2],
  frameCount: FRAME_COUNT,
  framesPerSecond: 3,
  build(shapes, _variant, frame) {
    const { startShape, addBox, addBall, addCylinder } = shapes;
    const turn = (frame * 360) / TOOTH_COUNT / FRAME_COUNT;
    addBody(shapes);
    addHole(shapes);

    addCog(
      shapes,
      { x: 1.68, y: 0.85, z: 27 },
      { radius: 0.46, thickness: 0.1, toothCount: TOOTH_COUNT, colour: INVENTOR.brass, angle: turn },
    );
    addCog(
      shapes,
      { x: 1.58, y: 3.1, z: 20 },
      { radius: 0.4, thickness: 0.1, toothCount: TOOTH_COUNT, colour: INVENTOR.copper, angle: -turn },
    );
    addGauge(shapes, { x: 1.62, y: 1.94, z: 38 }, 0.2, frame % 2 ? 0.3 : 0.36);
    addFrontPlate(shapes, 1.5, [2.68, 3.62], [29, 33], INVENTOR.steel);

    // A funnel, a boiler with a pipe, and three bulbs of which one is out
    startShape();
    addCylinder(0.85, 0.85, 0.14, 48, 56, INVENTOR.darkBrass);
    startShape();
    addCylinder(0.85, 0.85, 0.16, 56, 72, INVENTOR.brass, { taper: -0.36 });
    startShape();
    addCylinder(0.85, 0.85, 0.47, 72, 72.6, INVENTOR.darkIron);

    startShape();
    addCylinder(0.9, 3.1, 0.46, 34, 52, INVENTOR.copper);
    startShape();
    addBall({ x: 0.9, y: 3.1, z: 52 }, { x: 0.46, y: 0.46, z: 8 }, INVENTOR.copper, { minZ: 52 });
    startShape();
    addBox(0.42, 2.62, 40, 1.38, 3.58, 42, INVENTOR.brass, { chamfer: 0.28 });

    addPipe(
      shapes,
      [
        { x: 0.9, y: 3.1, z: 59 },
        { x: 0.9, y: 3.1, z: 78 },
        { x: 0.9, y: 2, z: 78 },
        { x: 0.9, y: 2, z: 48 },
      ],
      0.1,
      INVENTOR.steel,
    );

    [1.35, 1.75, 2.15].forEach((y, i) => addBulb(shapes, { x: 1.35, y, z: 48 }, 0.14, i !== 1));
  },
} satisfies SolidDefinition;
