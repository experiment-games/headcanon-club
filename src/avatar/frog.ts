import { getWornDefinition } from '../clothing/wardrobe';
import { shadeColour } from '../drawing/colour';
import type { BallForm, Sculptor } from '../drawing/solids';
import type { Clothes, Look } from '../types';
import { type AnimalStance, scaleSculptor } from './animals';
import { HEAD_FORM, HEAD_RADII } from './head';

// Someone who was turned into a frog by the cauldron. It wears a scarf in the colour of their top, and keeps their hat,
// so that everyone can still tell who it is.

const SKIN = '#6cc05a';
const DARK_SKIN = '#4e9f47';
const BELLY = '#e6f2b4';
const MOUTH = '#2f6a3a';
const CHEEK = '#f7a8c4';
const DARK = '#2a2740';
const WHITE = '#fffdf6';

const WIDE: BallForm = { squareness: 2.4 };
const MIDDLE_Y = 0.5;

/** The head is far forward, and wider than the body behind it. */
const HEAD = { x: 0.57, y: MIDDLE_Y, z: 13 };
const HEAD_SIZE = { x: 0.23, y: 0.31, z: 5 };

/** Hats are made for the head of a person. This is how much of that size they have, and the middle of what they fit on. */
const HAT_SIZE = 0.6;
const CROWN = { x: 0.37, z: 17.5 };

/** Adds a back leg: with the knee up beside the body, or stretched out behind it during a jump. */
function addLeg({ startShape, addBall, addBox }: Sculptor, side: number, isJumping: boolean): void {
  const y = MIDDLE_Y + side * 0.27;
  startShape();

  if (isJumping) {
    addBall({ x: 0.2, y, z: 4 }, { x: 0.22, y: 0.09, z: 3 }, DARK_SKIN);
    startShape();
    addBox(-0.1, y - 0.09, 1, 0.06, y + 0.09, 3, SKIN, { chamfer: 0.04 });

    return;
  }

  addBall({ x: 0.34, y, z: 5 }, { x: 0.2, y: 0.11, z: 5.5 }, DARK_SKIN, { minZ: 0 });
  startShape();
  addBox(0.4, y - 0.04 + side * 0.04, 0, 0.66, y + 0.06 + side * 0.04, 2, SKIN, { chamfer: 0.04 });
}

/** Adds an eye that bulges out on top of the head. */
function addEye({ startShape, addBall, addMark }: Sculptor, side: number, lift: number, isBlinking: boolean): void {
  const eye = { x: HEAD.x + 0.14, y: MIDDLE_Y + side * 0.18, z: HEAD.z + 5 + lift };
  const front = { ...eye, x: eye.x + 0.085 };
  startShape();
  addBall(eye, { x: 0.085, y: 0.1, z: 3 }, SKIN);

  if (isBlinking) {
    addMark(front, 3, 1, MOUTH);
  } else {
    addMark(front, 3, 3, WHITE);
    addMark(front, 2, 2, DARK);
  }
}

/** Makes the slopes and edges of a part of a hat fit its smaller size. */
function shrinkShape<Shape extends object>(shape: Shape): Shape {
  const shrink = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(shrink);
    }

    return typeof value === 'number' ? value * HAT_SIZE : value;
  };

  return Object.fromEntries(Object.entries(shape).map(([name, value]) => [name, shrink(value)])) as Shape;
}

/** Adds a hat that is small enough to stay behind the eyes, on a crown that fills it. */
function addHat(sculptor: Sculptor, clothes: Clothes, lift: number): void {
  const { hat } = clothes;

  if (!hat) {
    return;
  }

  const crown = { x: 0.5 + (CROWN.x - 0.5) / HAT_SIZE, y: MIDDLE_Y, z: (CROWN.z + lift) / HAT_SIZE };
  const scaled = scaleSculptor(sculptor, HAT_SIZE);
  const hatSculptor: Sculptor = {
    ...sculptor,
    ...scaled,
    addBox: (minX, minY, minZ, maxX, maxY, maxZ, colour, shape) =>
      scaled.addBox(minX, minY, minZ, maxX, maxY, maxZ, colour, shape && shrinkShape(shape)),
    addCylinder: (x, y, radius, minZ, maxZ, colour, shape) =>
      scaled.addCylinder(x, y, radius, minZ, maxZ, colour, shape && shrinkShape(shape)),
    addMark: (point, width, height, colour) =>
      scaled.addMark(point, Math.round(width * HAT_SIZE), Math.round(height * HAT_SIZE), colour),
  };
  sculptor.startShape();
  hatSculptor.addBall(crown, HEAD_RADII, SKIN, {}, HEAD_FORM);
  sculptor.startShape();
  getWornDefinition(clothes, 'hat')?.build(hatSculptor, crown, hat.colour);
}

/** Builds a frog that looks towards +x. */
export function buildFrog(sculptor: Sculptor, { clothes }: Look, { pose, frame, isBlinking }: AnimalStance): void {
  const { startShape, addBall, addBox, addMark } = sculptor;
  const isJumping = pose === 'walk';
  const lift = isJumping || frame % 2 ? 1 : 0;
  const scarf = clothes.top.colour;

  for (const side of [-1, 1]) {
    addLeg(sculptor, side, isJumping);
  }

  startShape();
  addBall({ x: 0.42, y: MIDDLE_Y, z: 6 + lift }, { x: 0.27, y: 0.25, z: 6 }, SKIN, { minZ: lift }, WIDE);
  startShape();
  addBall({ x: 0.55, y: MIDDLE_Y, z: 5 + lift }, { x: 0.18, y: 0.2, z: 4.5 }, BELLY, { minZ: lift });

  for (const side of [-1, 1]) {
    const y = MIDDLE_Y + side * 0.18;
    startShape();
    addBox(0.62, y - 0.05, 0, 0.72, y + 0.05, 6 + lift, SKIN, { chamfer: 0.03 });
  }

  startShape();
  addBall({ x: 0.53, y: MIDDLE_Y, z: 9 + lift }, { x: 0.23, y: 0.27, z: 2 }, scarf, {}, { squareness: 4 });
  startShape();
  addBox(0.74, MIDDLE_Y + 0.06, 4 + lift, 0.79, MIDDLE_Y + 0.16, 9 + lift, shadeColour(scarf, -0.12));

  startShape();
  addBall({ ...HEAD, z: HEAD.z + lift }, HEAD_SIZE, SKIN, { minZ: 9 + lift }, WIDE);
  addMark({ x: HEAD.x + HEAD_SIZE.x, y: MIDDLE_Y, z: HEAD.z - 1 + lift }, 10, 1, MOUTH);

  for (const side of [-1, 1]) {
    addMark({ x: HEAD.x + 0.16, y: MIDDLE_Y + side * 0.25, z: HEAD.z + 1 + lift }, 2, 1, CHEEK);
  }

  for (const side of [-1, 1]) {
    addEye(sculptor, side, lift, isBlinking);
  }

  addHat(sculptor, clothes, lift);
}
