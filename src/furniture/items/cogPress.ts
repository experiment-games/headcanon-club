import type { SolidDefinition } from '../definition';
import { addCog, addFrontPlate, INVENTOR } from '../inventorShape';

const FRAME_COUNT = 4;

/** How far the press is down in every frame while it works, in pixels. */
const STROKE = [0, 4, 9, 4];

/** How high the bottom of the block on top is, in pixels. */
const HEAD = 41;

/** Presses cogs out of a sheet of brass. In state 1 it works. */
export default {
  name: 'Cog press',
  category: 'work',
  searchWords: 'repair shop machine wheel',
  width: 1,
  depth: 1,
  stateCount: 2,
  frameCount: FRAME_COUNT,
  framesPerSecond: 7,
  build(shapes, isWorking, frame) {
    const { startShape, addBox, addCylinder, addMark, turnParts } = shapes;
    const drop = isWorking ? STROKE[frame] : 0;
    const turn = isWorking ? frame * 13 : 0;

    startShape();
    addBox(0.08, 0.08, 0, 0.92, 0.92, 3, INVENTOR.darkIron, { chamfer: 0.05 });
    startShape();
    addBox(0.12, 0.12, 3, 0.88, 0.88, 15, INVENTOR.iron, { chamfer: 0.04 });
    addFrontPlate(shapes, 0.88, [0.24, 0.76], [5, 13], INVENTOR.teal);
    addFrontPlate(shapes, 0.07, [0.24, 0.76], [5, 13], INVENTOR.teal);
    startShape();
    addBox(0.1, 0.1, 15, 0.9, 0.9, 18, INVENTOR.steel, { chamfer: 0.04, bevel: 0.03 });

    // The sheet of brass that goes through it, with holes where cogs came out
    startShape();
    addBox(0.34, 0.03, 18, 0.7, 0.97, 19, INVENTOR.paleBrass);
    addMark({ x: 0.52, y: 0.86, z: 19 }, 3, 2, INVENTOR.darkBrass);
    addMark({ x: 0.52, y: 0.14, z: 19 }, 3, 2, INVENTOR.darkBrass);

    for (const y of [0.2, 0.8]) {
      startShape();
      addCylinder(0.5, y, 0.065, 18, HEAD, INVENTOR.steel);
      startShape();
      addCylinder(0.5, y, 0.1, 18, 21, INVENTOR.brass);
    }

    // The stamp comes down on the sheet
    startShape();
    addCylinder(0.52, 0.5, 0.09, 30 - drop, HEAD, INVENTOR.steel);
    startShape();
    addCylinder(0.52, 0.5, 0.2, 28 - drop, 33 - drop, INVENTOR.darkIron);
    addCylinder(0.52, 0.5, 0.21, 28 - drop, 29.4 - drop, INVENTOR.brass);

    startShape();
    addBox(0.26, 0.06, HEAD, 0.74, 0.94, HEAD + 10, INVENTOR.red, { chamfer: 0.05, bevel: 0.05 });

    // A wheel on the front and on the back, which turns while it works
    for (const side of [-1, 1]) {
      const wheel = { x: 0.5 + side * 0.28, y: 0.5, z: HEAD + 5 };
      turnParts(wheel, { twist: side > 0 ? 0 : 180 }, () =>
        addCog(shapes, wheel, {
          radius: 0.17,
          thickness: 0.07,
          toothCount: 7,
          colour: INVENTOR.paleBrass,
          angle: turn,
        }),
      );
    }

    // Cogs that are done lie in a heap
    for (const [x, y, z, angle] of [
      [0.78, 0.3, 19.5, 0],
      [0.76, 0.34, 22, 25],
    ]) {
      const cog = { x, y, z };
      turnParts(cog, { forward: 90 }, () =>
        addCog(shapes, cog, { radius: 0.13, thickness: 0.1, toothCount: 7, colour: INVENTOR.brass, angle }),
      );
    }
  },
} satisfies SolidDefinition;
