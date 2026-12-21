import { TILE_LENGTH } from '../../config';
import type { Point3D } from '../../types';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';

const FRAME_COUNT = 8;
const MIDDLE = { x: 0.5, y: 0.5 };
const FACE_HEIGHT = 40;
const CASE_TOP = 51;

/** The cogs behind each window: where they are across and how high, with their size and colour. */
const WINDOW_COGS = [
  { across: -0.06, height: 15, radius: 0.13, toothCount: 8, colour: INVENTOR.brass, direction: 1 },
  { across: 0.11, height: 23.5, radius: 0.08, toothCount: 6, colour: INVENTOR.copper, direction: -1 },
];

/** A cog that lies flat and turns around a pin. The point is the middle of its bottom. */
function addLyingCog(
  { startShape, addBox, addCylinder, turnParts }: ShapeBuilder,
  { x, y, z }: Point3D,
  form: { radius: number; toothCount: number; colour: string; angle: number },
): void {
  const { radius, toothCount, colour, angle } = form;
  const halfTooth = (radius * Math.PI) / toothCount / 1.9;
  startShape();

  for (let i = 0; i < toothCount; i++) {
    turnParts({ x, y, z }, { twist: angle + (i * 360) / toothCount }, () =>
      addBox(x + radius * 0.8, y - halfTooth, z, x + radius + 0.06, y + halfTooth, z + 2, colour),
    );
  }

  addCylinder(x, y, radius, z, z + 2, colour);
}

/** A tall clock that shows its cogs, which never stop turning. */
export default {
  category: 'decoration',
  foundAt: 'activity',
  collectedWith: 'scrapyardRun',
  width: 1,
  depth: 1,
  frameCount: FRAME_COUNT,
  framesPerSecond: 2,
  build(shapes, _variant, frame) {
    const { startShape, addBox, addBall, addCylinder, addMark, turnParts } = shapes;

    // A cog is back where it started after one tooth, so that it turns slowly without a jump.
    const getAngle = (toothCount: number, direction: number) => (direction * frame * 360) / toothCount / FRAME_COUNT;

    startShape();
    addBox(0.16, 0.16, 0, 0.84, 0.84, 3, INVENTOR.darkBrass, { chamfer: 0.05 });
    startShape();
    addBox(0.21, 0.21, 3, 0.79, 0.79, 6, INVENTOR.brass, { chamfer: 0.05, bevel: 0.03 });
    startShape();
    addBox(0.27, 0.25, 6, 0.73, 0.75, 30, INVENTOR.teal, { chamfer: 0.04 });

    for (const side of [-1, 1]) {
      const surface = MIDDLE.x + side * 0.23;

      // A window at the front and at the back, with the cogs behind it
      startShape();
      addBox(surface - 0.015, 0.31, 8, surface + 0.015, 0.69, 28, INVENTOR.darkIron);

      for (const { across, height, radius, toothCount, colour, direction } of WINDOW_COGS) {
        const cog = { x: surface + side * 0.035, y: MIDDLE.y + side * across, z: height };
        turnParts(cog, { twist: side === 1 ? 0 : 180 }, () =>
          addCog(shapes, cog, { radius, thickness: 0.04, toothCount, colour, angle: getAngle(toothCount, direction) }),
        );
      }
    }

    // Rivets along the sides
    for (const side of [-1, 1]) {
      for (const height of [10, 18, 26]) {
        startShape();
        addBox(
          0.47,
          MIDDLE.y + side * 0.25 - 0.01,
          height - 1,
          0.53,
          MIDDLE.y + side * 0.25 + 0.01,
          height + 1,
          INVENTOR.paleBrass,
        );
      }
    }

    startShape();
    addBox(0.22, 0.2, 30, 0.78, 0.8, 32, INVENTOR.brass, { chamfer: 0.05 });
    startShape();
    addBox(0.24, 0.17, 32, 0.76, 0.83, CASE_TOP - 2, INVENTOR.teal, { chamfer: 0.07 });

    for (const side of [-1, 1]) {
      const face = { x: MIDDLE.x + side * 0.26, y: MIDDLE.y, z: FACE_HEIGHT };
      const surface = face.x + (side * 1.8) / TILE_LENGTH;

      turnParts(face, { forward: side * -90 }, () => {
        startShape();
        addCylinder(face.x, face.y, 0.3, face.z, face.z + 1.4, INVENTOR.brass);
        startShape();
        addCylinder(face.x, face.y, 0.24, face.z + 1.4, face.z + 1.8, INVENTOR.cream);
      });

      for (const [across, up] of [
        [0, 3.6],
        [0, -3.6],
        [0.18, 0],
        [-0.18, 0],
      ]) {
        addMark({ x: surface, y: MIDDLE.y + across, z: face.z + up }, 1, 1, INVENTOR.darkBrass);
      }

      // It is always ten past ten, and a red hand counts the seconds
      for (const [angle, length] of [
        [-60, 3],
        [60, 4.2],
      ]) {
        turnParts(face, { sideways: side * angle }, () => {
          startShape();
          addBox(surface - 0.01, 0.475, face.z, surface + 0.01, 0.525, face.z + length, INVENTOR.darkIron);
        });
      }

      turnParts(face, { sideways: (-side * frame * 360) / FRAME_COUNT }, () => {
        startShape();
        addBox(surface - 0.01, 0.48, face.z, surface + 0.012, 0.52, face.z + 4.6, INVENTOR.red);
      });

      addMark({ x: surface + side * 0.012, y: MIDDLE.y, z: face.z }, 2, 2, INVENTOR.darkIron);
    }

    startShape();
    addBox(0.2, 0.13, CASE_TOP - 2, 0.8, 0.87, CASE_TOP, INVENTOR.brass, { chamfer: 0.07, bevel: 0.04 });

    // A cog lies on top and turns around a bell
    addLyingCog(
      shapes,
      { ...MIDDLE, z: CASE_TOP },
      {
        radius: 0.22,
        toothCount: 8,
        colour: INVENTOR.copper,
        angle: getAngle(8, 1),
      },
    );
    startShape();
    addBall({ ...MIDDLE, z: CASE_TOP + 2 }, { x: 0.14, y: 0.14, z: 4.5 }, INVENTOR.brass, { minZ: CASE_TOP + 2 });
    startShape();
    addBall({ ...MIDDLE, z: CASE_TOP + 7.2 }, { x: 0.05, y: 0.05, z: 1.3 }, INVENTOR.red);
  },
} satisfies SolidDefinition;
