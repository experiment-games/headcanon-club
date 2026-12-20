import { TILE_LENGTH } from '../../config';
import { shadeColour } from '../../drawing/colour';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { INVENTOR } from '../inventorShape';

/** Where the middle of the cog is, and how far its teeth and its face reach from there, in tiles. */
const COG = { x: 0.5, y: 1.5, z: 17, radius: 1.2, halfThickness: 0.2, toothCount: 12, angle: 15 };
const HOLE_COUNT = 5;
const MOSS = '#5fa14c';

/**
 * A disc that stands upright and looks to the front, in slices of a pixel. Nothing of it is below the ground. The
 * middle is in tiles from that of the cog, and in pixels above it.
 */
function addDisc(
  { addBox }: ShapeBuilder,
  [across, up]: [number, number],
  radius: number,
  [back, front]: [number, number],
  colour: string,
): void {
  const middle = COG.z + up;
  const height = radius * TILE_LENGTH;

  for (let z = Math.max(0, Math.floor(middle - height)); z < middle + height; z++) {
    const distance = (z + 0.5 - middle) / height;
    const reach = radius * Math.sqrt(Math.max(0, 1 - distance * distance));

    if (reach > 0.02) {
      addBox(COG.x + back, COG.y + across - reach, z, COG.x + front, COG.y + across + reach, z + 1, colour);
    }
  }
}

/** Half of it is in the ground, and grass grows around it. */
export default {
  name: 'Giant cog',
  category: 'scenery',
  width: 1,
  depth: 3,
  height: 66,
  build(shapes) {
    const { startShape, addBox, addBall, addMark, turnParts } = shapes;
    const { x, y, z, radius, halfThickness, toothCount, angle } = COG;
    const height = radius * TILE_LENGTH;
    const halfTooth = (radius * Math.PI) / toothCount / 1.9;
    const dark = shadeColour(INVENTOR.rust, -0.22);
    startShape();

    for (let i = 0; i < toothCount; i++) {
      const turn = angle + (i * 360) / toothCount;

      // Only the teeth that are above the ground
      if (Math.cos((turn * Math.PI) / 180) > -0.5) {
        turnParts({ x, y, z }, { sideways: turn }, () =>
          addBox(
            x - halfThickness,
            y - halfTooth,
            z + height * 0.9,
            x + halfThickness,
            y + halfTooth,
            z + height + 6,
            INVENTOR.rust,
            {
              taper: [0, halfTooth * 0.3],
            },
          ),
        );
      }
    }

    addDisc(shapes, [0, 0], radius, [-halfThickness, halfThickness], INVENTOR.rust);

    // Both sides have a face that lies deeper, holes all around, and a hub with a bolt in it
    for (const side of [-1, 1]) {
      const getSpan = (depth: number): [number, number] =>
        side > 0 ? [halfThickness, halfThickness + depth] : [-halfThickness - depth, -halfThickness];

      startShape();
      addDisc(shapes, [0, 0], radius * 0.78, getSpan(0.03), dark);

      for (let i = 0; i < HOLE_COUNT; i++) {
        const turn = ((i + 0.5) / HOLE_COUNT) * Math.PI * 2;
        startShape();
        addDisc(
          shapes,
          [Math.sin(turn) * radius * 0.5, Math.cos(turn) * height * 0.5],
          radius * 0.15,
          getSpan(0.04),
          '#4a2f33',
        );
      }

      startShape();
      addDisc(shapes, [0, 0], radius * 0.26, getSpan(0.09), shadeColour(INVENTOR.rust, 0.25));
      startShape();
      addDisc(shapes, [0, 0], radius * 0.1, getSpan(0.13), INVENTOR.brass);
    }

    // Moss on top of it
    for (const [across, up, size] of [
      [-0.28, height + 5, 0.2],
      [0.5, height * 0.86 + 5, 0.16],
      [-0.86, height * 0.66 + 4, 0.14],
    ]) {
      startShape();
      addBall({ x, y: y + across, z: z + up }, { x: halfThickness + 0.03, y: size, z: 2.2 }, MOSS, {
        minZ: z + up - 0.6,
      });
    }

    // Grass and flowers around it
    for (const { x: tuftX, y: tuftY, size, flower } of [
      { x: 0.82, y: 0.5, size: 0.2, flower: '#ffffff' },
      { x: 0.86, y: 1.25, size: 0.15, flower: null },
      { x: 0.84, y: 2.4, size: 0.22, flower: '#ffd166' },
      { x: 0.16, y: 2.66, size: 0.16, flower: null },
      { x: 0.14, y: 0.8, size: 0.18, flower: '#ffd166' },
    ]) {
      startShape();
      addBall({ x: tuftX, y: tuftY, z: 1 }, { x: size * 0.7, y: size, z: size * 26 }, MOSS, { minZ: 0 });

      if (flower) {
        addMark({ x: tuftX, y: tuftY, z: size * 26 }, 2, 2, flower);
      }
    }
  },
} satisfies SolidDefinition;
