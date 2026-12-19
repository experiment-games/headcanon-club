import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';
import { addRing } from '../ringShape';

const IRON = '#5f6f92';
const ROPE = '#d9b877';

/** The arms go up from the bottom in parts, each turned further to the side than the one before. */
const ARM_ANGLES = [72, 50, 24];
const ARM_LENGTH = 6;

export default {
  name: 'Anchor',
  category: 'decoration',
  searchWords: 'pirate ship boat iron',
  foundAt: 'treasure',
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addBox, turnParts } = shapes;

    // A coil of rope that keeps it upright
    for (const [z, radius] of [
      [0, 0.4],
      [3, 0.34],
    ]) {
      startShape();
      addRing(
        shapes,
        { x: 0.5, y: 0.5, z },
        { radius, thickness: 0.12, height: 3, segments: 14 },
        shadeColour(ROPE, z / 30),
      );
    }

    // Shank and stock
    startShape();
    addBox(0.45, 0.46, 4, 0.55, 0.54, 34, IRON);
    startShape();
    addBox(0.44, 0.26, 27, 0.56, 0.74, 30, shadeColour(IRON, -0.15), { bevel: 0.02 });

    for (const side of [-1, 1]) {
      let end = { x: 0.5, y: 0.5, z: 5 };
      startShape();

      for (const angle of ARM_ANGLES) {
        const start = end;
        turnParts(start, { sideways: -side * angle }, () =>
          addBox(start.x - 0.05, start.y - 0.045, start.z, start.x + 0.05, start.y + 0.045, start.z + ARM_LENGTH, IRON),
        );
        const radians = (angle / 180) * Math.PI;
        end = {
          x: start.x,
          y: start.y + (side * Math.sin(radians) * (ARM_LENGTH - 0.8)) / 20,
          z: start.z + Math.cos(radians) * (ARM_LENGTH - 0.8),
        };
      }

      startShape();
      addBox(0.44, end.y - 0.09, end.z - 2, 0.56, end.y + 0.09, end.z + 5, shadeColour(IRON, 0.12), {
        taper: [0.02, 0.08],
      });
    }

    // Ring at the top, with the end of the rope through it
    startShape();
    addBox(0.47, 0.4, 34, 0.53, 0.45, 40, IRON);
    addBox(0.47, 0.55, 34, 0.53, 0.6, 40, IRON);
    addBox(0.47, 0.4, 39, 0.53, 0.6, 41, IRON);
    startShape();
    addBox(0.42, 0.47, 35, 0.58, 0.53, 38, ROPE);
    addBox(0.55, 0.47, 20, 0.59, 0.53, 38, ROPE);
  },
} satisfies SolidDefinition;
