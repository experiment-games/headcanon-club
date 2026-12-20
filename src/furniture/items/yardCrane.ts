import { shadeColour } from '../../drawing/colour';
import type { Point3D } from '../../types';
import { addRope } from '../beamShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addBulb, addCog, INVENTOR } from '../inventorShape';
import { getNightVariant } from '../buildingShape';

// The way into the inventors' yard: a crane with a basket, which lifts people over the fence.

const PAINT = '#f2b233';
const STRIPE = '#3b3a5a';
const WICKER = '#c98a4f';

const MIDDLE = 1.5;
const MAST = { minX: 0.42, maxX: 1.02, minY: 1.2, maxY: 1.8, bottom: 9, top: 126 };
const POST = 0.1;
const SECTION_HEIGHT = 19.5;

/** The arm, with the wheel that the cable hangs from. */
const ARM = { start: 0.08, end: 2.95, bottom: 126, top: 131 };
const TIP = { x: 0.72, y: MIDDLE, z: 152 };
const HOOK_X = 2.5;

const BASKET = { minX: 2.08, maxX: 2.92, minY: 1.08, maxY: 1.92, side: 13 };
const FLOOR = 2;

/** From the floor of the basket to where its ropes come together, above the head of who stands in it. */
const ROPE_HEIGHT = 61;

const STEP_COUNT = 9;
const STEP_HEIGHT = 6;
const LIFT_STEPS = Array.from({ length: STEP_COUNT }, (_step, i) => FLOOR + i * STEP_HEIGHT);

function addFoot({ startShape, addBox, addMark }: ShapeBuilder): void {
  startShape();
  addBox(0.12, 0.86, 0, 1.36, 2.14, 5, '#8f8aa6', { chamfer: 0.08, bevel: 0.04 });
  startShape();
  addBox(0.26, 1.04, 5, 1.18, 1.96, 9, STRIPE, { bevel: 0.04 });

  for (const y of [1.1, 1.36, 1.62, 1.88]) {
    addMark({ x: 1.18, y, z: 7 }, 2, 2, PAINT);
  }
}

function addMast(shapes: ShapeBuilder): void {
  const { startShape, addBox } = shapes;
  const { minX, maxX, minY, maxY, bottom, top } = MAST;
  const sections = Math.floor((top - bottom) / SECTION_HEIGHT);

  for (let i = 0; i < sections; i++) {
    const z = bottom + i * SECTION_HEIGHT;
    const isEven = i % 2 === 0;
    startShape();
    addRope(
      shapes,
      { x: maxX - POST / 2, y: isEven ? minY : maxY, z },
      { x: maxX - POST / 2, y: isEven ? maxY : minY, z: z + SECTION_HEIGHT },
      0.06,
      shadeColour(PAINT, -0.12),
    );
    addRope(
      shapes,
      { x: isEven ? minX : maxX, y: maxY - POST / 2, z },
      { x: isEven ? maxX : minX, y: maxY - POST / 2, z: z + SECTION_HEIGHT },
      0.06,
      shadeColour(PAINT, -0.2),
    );
    startShape();
    addBox(minX, minY, z + SECTION_HEIGHT - 2, maxX, maxY, z + SECTION_HEIGHT, shadeColour(PAINT, 0.1));
  }

  for (const x of [minX, maxX - POST]) {
    for (const y of [minY, maxY - POST]) {
      startShape();
      addBox(x, y, bottom, x + POST, y + POST, top, PAINT);
    }
  }
}

function addArm(shapes: ShapeBuilder): void {
  const { startShape, addBox, addBall, addMark } = shapes;
  const { start, end, bottom, top } = ARM;
  startShape();
  addBox(start, MIDDLE - 0.11, bottom, end, MIDDLE + 0.11, top, PAINT);

  for (let x = 1.3; x < end - 0.2; x += 0.4) {
    startShape();
    addBox(x, MIDDLE - 0.12, bottom, x + 0.16, MIDDLE + 0.12, top, STRIPE);
  }

  // The mast goes on to a point, with cables to both ends of the arm
  startShape();
  addBox(TIP.x - 0.16, MIDDLE - 0.16, top, TIP.x + 0.16, MIDDLE + 0.16, TIP.z, PAINT, { taper: 0.11 });
  const tip: Point3D = { ...TIP, z: TIP.z - 2 };
  startShape();
  addRope(shapes, tip, { x: end - 0.1, y: MIDDLE, z: top }, 0.05, STRIPE);
  addRope(shapes, tip, { x: start + 0.1, y: MIDDLE, z: top }, 0.05, STRIPE);
  startShape();
  addBall({ ...TIP, z: TIP.z + 2 }, { x: 0.09, y: 0.09, z: 2.4 }, INVENTOR.red);

  // The weight at the back
  startShape();
  addBox(start - 0.04, MIDDLE - 0.28, bottom - 13, start + 0.34, MIDDLE + 0.28, bottom + 1, '#8f8aa6', { bevel: 0.04 });
  addMark({ x: start + 0.1, y: MIDDLE + 0.28, z: bottom - 6 }, 3, 3, PAINT);
}

/** The cabin on the mast, with a window and a cog that winds up the cable. */
function addCabin(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addBox, addMark } = shapes;
  startShape();
  addBox(0.3, 1.06, 78, 1.22, 1.94, 102, INVENTOR.red, { chamfer: 0.05 });
  startShape();
  addBox(1.22, 1.18, 88, 1.25, 1.82, 99, isLit ? '#ffe08a' : '#bfe9f2', { isGlowing: isLit });
  addMark({ x: 1.25, y: 1.36, z: 95 }, 2, 3, '#ffffff');
  startShape();
  addBox(0.46, 1.94, 88, 1.06, 1.97, 99, isLit ? '#ffe08a' : '#9fd3e6', { isGlowing: isLit });
  startShape();
  addBox(0.22, 0.98, 102, 1.32, 2.02, 105, INVENTOR.cream, { bevel: 0.04 });
  addCog(
    shapes,
    { x: 1.28, y: MIDDLE, z: 80 },
    { radius: 0.22, thickness: 0.1, toothCount: 8, colour: INVENTOR.brass },
  );
}

function addBasket(shapes: ShapeBuilder, floor: number): void {
  const { startShape, addBox, addBall, addCylinder } = shapes;
  const { minX, maxX, minY, maxY, side } = BASKET;
  const top = floor + side;
  const hook: Point3D = { x: HOOK_X, y: MIDDLE, z: floor + ROPE_HEIGHT };

  startShape();
  addBox(minX, minY, floor - 2, maxX, maxY, floor, shadeColour(WICKER, -0.3));

  const walls = [
    { part: 'back', box: [minX, minY, minX + 0.08, maxY] },
    { part: 'left', box: [minX, minY, maxX, minY + 0.08] },
    { part: 'right', box: [minX, maxY - 0.08, maxX, maxY] },
    { part: 'front', box: [maxX - 0.08, minY, maxX, maxY] },
  ] as const;

  for (const { part, box } of walls) {
    const [startX, startY, endX, endY] = box;
    startShape(part);

    // Rows that are woven, with a thick rim
    for (let i = 0; i < 4; i++) {
      const z = floor - 2 + i * 3.5;
      addBox(startX, startY, z, endX, endY, z + 3.5, shadeColour(WICKER, i % 2 ? 0.1 : -0.1));
    }

    startShape(part);
    addBox(startX - 0.02, startY - 0.02, top - 1, endX + 0.02, endY + 0.02, top + 2, INVENTOR.red);
  }

  for (const [x, y, part] of [
    [minX + 0.06, minY + 0.06, 'back'],
    [minX + 0.06, maxY - 0.06, 'right'],
    [maxX - 0.06, minY + 0.06, 'left'],
    [maxX - 0.06, maxY - 0.06, 'front'],
  ] as const) {
    startShape(part);
    addRope(shapes, { x, y, z: top }, hook, 0.04, '#7a5a3c');
  }

  startShape('top');
  addBox(HOOK_X - 0.025, MIDDLE - 0.025, hook.z, HOOK_X + 0.025, MIDDLE + 0.025, ARM.bottom, STRIPE);
  startShape('top');
  addBall({ ...hook, z: hook.z + 1 }, { x: 0.1, y: 0.1, z: 3 }, INVENTOR.brass);
  startShape('top');
  addCylinder(HOOK_X, MIDDLE, 0.13, ARM.bottom - 4, ARM.bottom, INVENTOR.darkIron);
}

export default {
  name: 'Crane with a basket',
  category: 'scenery',
  width: 3,
  depth: 3,
  height: 160,
  entrance: [3, 1],
  boardingTile: [2, 1],
  stateCount: STEP_COUNT,
  liftSteps: LIFT_STEPS,
  getVariant: (state, surroundings) => state * 2 + getNightVariant(state, surroundings),
  getLight: (_furniture, { isDark }) =>
    isDark ? { z: 40, position: [1.6, 2.2], radius: 78, colour: '#ffd98a', intensity: 0.8 } : null,
  build(shapes, variant) {
    const isLit = variant % 2 === 1;
    addFoot(shapes);
    addMast(shapes);
    addCabin(shapes, isLit);
    addArm(shapes);
    addBasket(shapes, LIFT_STEPS[Math.floor(variant / 2)]);

    // A lamp next to the steps
    const { startShape, addCylinder } = shapes;
    startShape();
    addCylinder(1.7, 2.6, 0.05, 0, 34, INVENTOR.darkIron);
    addBulb(shapes, { x: 1.7, y: 2.6, z: 34 }, 0.17, isLit);
  },
} satisfies SolidDefinition;
