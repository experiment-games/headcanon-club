import { shadeColour } from '../../drawing/colour';
import type { Point3D } from '../../types';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const YELLOW = '#ffd23f';
const SOLE = '#3a3f5c';

/** A rain boot that stands on a point and looks towards +x. */
function addBoot({ startShape, addBox, addCylinder, addBall }: ShapeBuilder, { x, y, z }: Point3D): void {
  startShape();
  addBox(x - 0.1, y - 0.1, z, x + 0.28, y + 0.1, z + 1.2, SOLE, { chamfer: 0.04 });
  startShape();
  addBall({ x: x + 0.12, y, z: z + 2 }, { x: 0.17, y: 0.1, z: 3.2 }, YELLOW, { minZ: z + 1.2 }, { squareness: 2.8 });
  addCylinder(x, y, 0.1, z + 1.2, z + 11, YELLOW, { taper: -0.012 });
  startShape();
  addCylinder(x, y, 0.118, z + 11, z + 12.5, shadeColour(YELLOW, 0.3));
  startShape();
  addCylinder(x, y, 0.085, z + 12.5, z + 12.8, shadeColour(YELLOW, -0.5));
}

/** A pair of yellow rain boots that someone lost in the rain. One stands, and the other fell over. */
export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  build(shapes) {
    addBoot(shapes, { x: 0.36, y: 0.3, z: 0 });

    const fallen = { x: 0.5, y: 0.7, z: 2.2 };
    shapes.turnParts(fallen, { sideways: -90, twist: -25 }, () => addBoot(shapes, { ...fallen, z: fallen.z }));
  },
} satisfies SolidDefinition;
