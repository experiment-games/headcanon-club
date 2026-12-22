import { shadeColour } from '../drawing/colour';
import type { Point3D } from '../types';
import type { ShapeBuilder, SurroundingPart } from './definition';

// What fell through the grates of the night city into the storm drains, as it lies or stands on furniture. Each thing
// looks towards +x, and the point is the middle of its foot.

const WHITE = '#fffdf6';
const DARK = '#2a2740';

export const LOST = {
  sock: '#ef6f6c',
  duck: '#ffd84a',
  button: '#5ec8ff',
  marble: '#9fe7c4',
  key: '#e0a63c',
  mitten: '#b58cff',
  boot: '#ffd23f',
  umbrella: '#ff6fae',
};

/** A rubber duck with an orange beak. */
export function addLostDuck(
  { startShape, addBall, addBox, addMark }: ShapeBuilder,
  { x, y, z }: Point3D,
  part?: SurroundingPart,
): void {
  startShape(part);
  addBall({ x, y, z: z + 2.5 }, { x: 0.13, y: 0.11, z: 3 }, LOST.duck, { minZ: z });
  addBall({ x: x - 0.11, y, z: z + 3.6 }, { x: 0.06, y: 0.07, z: 1.8 }, LOST.duck);
  addBall({ x: x + 0.06, y, z: z + 6.4 }, { x: 0.085, y: 0.085, z: 2.6 }, LOST.duck);
  addMark({ x: x + 0.12, y: y - 0.045, z: z + 7 }, 1, 1, DARK);
  addMark({ x: x + 0.12, y: y + 0.045, z: z + 7 }, 1, 1, DARK);
  startShape(part);
  addBox(x + 0.12, y - 0.04, z + 5, x + 0.2, y + 0.04, z + 6.4, '#ff8a3c');
}

/** A glass marble with a swirl of colour in it. */
export function addLostMarble({ startShape, addBall, addMark }: ShapeBuilder, { x, y, z }: Point3D): void {
  startShape();
  addBall({ x, y, z: z + 2.4 }, { x: 0.1, y: 0.1, z: 2.4 }, LOST.marble);
  addMark({ x: x + 0.09, y: y + 0.02, z: z + 2.6 }, 2, 1, '#ff6fae');
  addMark({ x: x + 0.08, y: y - 0.03, z: z + 1.6 }, 2, 1, '#ffd84a');
  addMark({ x: x + 0.06, y: y - 0.05, z: z + 3.8 }, 1, 1, WHITE);
}

/** A striped sock that hangs over an edge: the point is where it bends over it. */
export function addLostSock({ startShape, addBox, addMark }: ShapeBuilder, { x, y, z }: Point3D): void {
  startShape();
  addBox(x - 0.02, y - 0.06, z - 6, x + 0.05, y + 0.06, z + 1, LOST.sock, { bevel: 0.02 });
  addBox(x - 0.02, y - 0.06, z - 8, x + 0.13, y + 0.06, z - 5, LOST.sock, { chamfer: 0.02 });
  addBox(x - 0.16, y - 0.06, z, x + 0.05, y + 0.06, z + 1.4, LOST.sock);
  addMark({ x: x + 0.05, y, z: z - 1 }, 3, 1, WHITE);
  addMark({ x: x + 0.05, y, z: z - 3 }, 3, 1, WHITE);
}

/** A woolly mitten that lies flat, with its thumb to the side. */
export function addLostMitten({ startShape, addBall, addBox, addMark }: ShapeBuilder, { x, y, z }: Point3D): void {
  startShape();
  addBall({ x: x + 0.03, y, z: z + 1.4 }, { x: 0.14, y: 0.1, z: 1.9 }, LOST.mitten, { minZ: z }, { squareness: 2.6 });
  addBall({ x: x + 0.02, y: y + 0.11, z: z + 1.2 }, { x: 0.07, y: 0.055, z: 1.4 }, LOST.mitten, { minZ: z });
  addMark({ x: x + 0.05, y, z: z + 3 }, 2, 1, shadeColour(LOST.mitten, 0.35));
  startShape();
  addBox(x - 0.17, y - 0.1, z, x - 0.08, y + 0.1, z + 2.6, WHITE, { bevel: 0.02 });
}

/** A round button with four holes, which leans back against something. */
export function addLostButton({ startShape, addCylinder, addMark, turnParts }: ShapeBuilder, point: Point3D): void {
  const { x, y, z } = point;
  const middle = { x, y, z: z + 3 };
  startShape();
  turnParts(middle, { forward: -78 }, () => addCylinder(x, y, 0.15, middle.z - 0.8, middle.z + 0.8, LOST.button));

  for (const [across, up] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    addMark({ x: x + 0.05, y: y + across * 0.045, z: middle.z + up }, 1, 1, shadeColour(LOST.button, -0.45));
  }
}

/** An old key that hangs from a hook: the point is the hook, on a board that looks towards +x. */
export function addLostKey({ startShape, addBox, addCylinder, turnParts }: ShapeBuilder, { x, y, z }: Point3D): void {
  const bow = { x: x + 0.03, y, z: z - 2 };
  startShape();
  addBox(x, y - 0.02, z - 0.5, x + 0.06, y + 0.02, z + 0.8, '#3a3f5c');
  startShape();
  turnParts(bow, { forward: 90 }, () => addCylinder(bow.x, bow.y, 0.08, bow.z - 0.6, bow.z + 0.6, LOST.key));
  startShape();
  addBox(x + 0.01, y - 0.025, z - 9, x + 0.05, y + 0.025, z - 3, LOST.key);
  addBox(x + 0.01, y + 0.025, z - 9, x + 0.05, y + 0.07, z - 8, LOST.key);
  addBox(x + 0.01, y + 0.025, z - 7, x + 0.05, y + 0.06, z - 6, LOST.key);
}

/** A rain boot with a lighter rim. */
export function addLostBoot({ startShape, addBox, addCylinder, addBall }: ShapeBuilder, { x, y, z }: Point3D): void {
  startShape();
  addBox(x - 0.09, y - 0.09, z, x + 0.24, y + 0.09, z + 1, '#3a3f5c', { chamfer: 0.04 });
  startShape();
  addBall({ x: x + 0.1, y, z: z + 1.8 }, { x: 0.15, y: 0.09, z: 2.8 }, LOST.boot, { minZ: z + 1 }, { squareness: 2.8 });
  addCylinder(x, y, 0.09, z + 1, z + 9, LOST.boot, { taper: -0.01 });
  startShape();
  addCylinder(x, y, 0.105, z + 9, z + 10.2, shadeColour(LOST.boot, 0.3));
  startShape();
  addCylinder(x, y, 0.075, z + 10.2, z + 10.5, shadeColour(LOST.boot, -0.5));
}
