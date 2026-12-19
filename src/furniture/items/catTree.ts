import { shadeColour } from '../../drawing/colour';
import type { SolidDefinition } from '../definition';
import { addRing } from '../ringShape';

const CARPET = '#b9a3d6';
const ROPE = '#dcbf8c';

interface Post {
  x: number;
  y: number;
  bottom: number;
  top: number;
}

const POSTS: Post[] = [
  { x: 0.32, y: 0.34, bottom: 3, top: 26 },
  { x: 0.68, y: 0.66, bottom: 3, top: 15 },
  { x: 0.34, y: 0.36, bottom: 28, top: 43 },
];

export default {
  name: 'Cat tree',
  category: 'pets',
  searchWords: 'animal scratch post climb tower',
  unlockPrice: 20,
  width: 1,
  depth: 1,
  build(shapes) {
    const { startShape, addBox, addCylinder, addBall } = shapes;
    startShape();
    addBox(0.08, 0.08, 0, 0.92, 0.92, 3, CARPET, { chamfer: 0.06, bevel: 0.03 });

    // Posts with rope wound around them
    for (const { x, y, bottom, top } of POSTS) {
      startShape();

      for (let z = bottom; z < top; z += 2) {
        const colour = (z - bottom) % 4 ? ROPE : shadeColour(ROPE, -0.16);
        addCylinder(x, y, 0.075, z, Math.min(top, z + 2), colour);
      }
    }

    // Two platforms, and a nest at the top
    startShape();
    addCylinder(0.66, 0.64, 0.27, 15, 18, CARPET, { bevel: 0.03 });
    startShape();
    addCylinder(0.36, 0.38, 0.29, 25, 28, shadeColour(CARPET, 0.08), { bevel: 0.03 });
    startShape();
    addCylinder(0.36, 0.38, 0.22, 42, 46, shadeColour(CARPET, -0.1), { taper: -0.06 });
    startShape();
    addCylinder(0.36, 0.38, 0.24, 46, 47, '#fff3f8');
    startShape();
    addRing(
      shapes,
      { x: 0.36, y: 0.38, z: 45 },
      { radius: 0.31, thickness: 0.08, height: 4, segments: 16 },
      shadeColour(CARPET, 0.14),
    );

    // Ball on a string
    startShape();
    addBox(0.59, 0.44, 19, 0.61, 0.46, 26, '#fffdf6');
    startShape();
    addBall({ x: 0.6, y: 0.45, z: 19.5 }, { x: 0.07, y: 0.07, z: 1.8 }, '#f2637e');
  },
} satisfies SolidDefinition;
