import { TILE_LENGTH } from '../config';
import { shadeColour } from '../drawing/colour';
import type { Turn } from '../drawing/turns';
import type { Point3D, Vector } from '../types';
import type { ShapeBuilder } from './definition';
import { INVENTOR } from './inventorShape';

// A little robot of the scrapyard that has all its bolts tight: a can for a body, one large lens, and brass trim.
// It looks towards +x.

export interface RobotLook {
  paint: string;
  /** The rims, bands and hands. */
  trim: string;
  lens: string;
}

export type RobotEye = 'look' | 'blink' | 'smile';

export interface RobotFace {
  eye: RobotEye;
  /** Where the pupil is, in pixels from the middle of the lens. */
  pupil?: Vector;
  /** How far the head tips to its side, and how far it bows, in degrees. */
  tilt?: number;
  bow?: number;
  /** Whether the lens gives off light. */
  isGlowing?: boolean;
}

const TYRE = '#3b3a5a';
const PUPIL = '#1d1b30';
const SLIT = '#2a2740';

export const ROBOT_BODY_RADIUS = 0.29;
export const ROBOT_BODY_HEIGHT = 8;
export const ROBOT_HEAD_RADII: Point3D = { x: 0.34, y: 0.38, z: 6.2 };
const LENS_RADIUS = 0.2;
const WHEEL_RADIUS = 0.3;
const WHEEL_WIDTH = 5;
const ARM_LENGTH = 6;

/** How high the body of a robot starts above the floor that its wheel stands on. */
export const ROBOT_WHEEL_HEIGHT = 10;

/** Closed eyes, as rows of five pixels around the middle of the lens. A hash is a dark pixel. */
const EYE_PICTURES: Record<Exclude<RobotEye, 'look'>, string[]> = {
  blink: ['.....', '.....', '.###.', '.....', '.....'],
  smile: ['.....', '.###.', '#...#', '.....', '.....'],
};

/** One fat wheel that rolls towards +x, with the fork that holds it. The point is where it touches the floor. */
export function addRobotWheel(
  { startShape, addBox, addCylinder, addMark, turnParts }: ShapeBuilder,
  { x, y, z }: Point3D,
  trim: string,
): void {
  const centre = { x, y, z: z + WHEEL_RADIUS * TILE_LENGTH };
  const halfWidth = WHEEL_WIDTH / 2;
  const sideY = halfWidth / TILE_LENGTH;

  // Upright cylinders that are turned on their side
  const addAcross = (radius: number, reach: number, colour: string) =>
    turnParts(centre, { sideways: 90 }, () =>
      addCylinder(centre.x, centre.y, radius, centre.z - reach, centre.z + reach, colour),
    );

  startShape();
  addAcross(WHEEL_RADIUS, halfWidth, TYRE);
  addAcross(WHEEL_RADIUS * 0.6, halfWidth + 0.3, shadeColour(TYRE, 0.22));

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + 0.4;
    const reach = WHEEL_RADIUS * 0.84;

    for (const side of [-1, 1]) {
      const stud = {
        x: centre.x + Math.cos(angle) * reach,
        y: centre.y + side * sideY,
        z: centre.z + Math.sin(angle) * reach * TILE_LENGTH,
      };
      addMark(stud, 2, 1, shadeColour(TYRE, 0.5));
    }
  }

  startShape();
  addAcross(WHEEL_RADIUS * 0.34, halfWidth + 1, trim);
  startShape();

  for (const side of [-1, 1]) {
    const forkY = y + side * (sideY + 0.035);
    addBox(x - 0.04, forkY - 0.02, centre.z - 1, x + 0.04, forkY + 0.02, z + ROBOT_WHEEL_HEIGHT + 1, INVENTOR.iron);
  }
}

/**
 * The body, with a lamp on its chest and a hatch on its back. The point is the middle of its bottom. Without a colour for
 * the lamp, it is off.
 */
export function addRobotBody(
  { startShape, addBox, addCylinder, addMark }: ShapeBuilder,
  { x, y, z }: Point3D,
  { paint, trim }: RobotLook,
  lamp?: string,
): void {
  const top = z + ROBOT_BODY_HEIGHT;
  const middle = z + ROBOT_BODY_HEIGHT / 2;
  const band = shadeColour(trim, -0.08);
  startShape();
  addCylinder(x, y, ROBOT_BODY_RADIUS - 0.03, z, z + 1, band);
  addCylinder(x, y, ROBOT_BODY_RADIUS, z + 1, top - 1, paint);
  addCylinder(x, y, ROBOT_BODY_RADIUS + 0.02, z + 1, z + 2.5, band);
  addCylinder(x, y, ROBOT_BODY_RADIUS, top - 1, top, paint, { taper: 0.05 });

  const front = x + ROBOT_BODY_RADIUS - 0.01;
  startShape();
  addBox(front - 0.02, y - 0.1, middle - 2, front + 0.03, y + 0.1, middle + 2.5, INVENTOR.cream, { chamfer: 0.03 });
  addMark({ x: front + 0.03, y, z: middle + 0.5 }, 2, 2, lamp ?? INVENTOR.lampOff);

  if (lamp) {
    addMark({ x: front + 0.03, y, z: middle + 0.5 }, 1, 1, '#ffffff', [-1, -1]);
  }

  const back = x - ROBOT_BODY_RADIUS + 0.01;
  startShape();
  addBox(back - 0.03, y - 0.11, middle - 2.5, back + 0.02, y + 0.11, middle + 2.5, trim, { chamfer: 0.03 });
  addMark({ x: back - 0.03, y, z: middle + 1 }, 3, 1, SLIT);
  addMark({ x: back - 0.03, y, z: middle - 1 }, 3, 1, SLIT);
}

function addLens(shapes: ShapeBuilder, centre: Point3D, { trim, lens }: RobotLook, face: RobotFace): void {
  const { startShape, addCylinder, addMark, turnParts } = shapes;
  const { eye, pupil = [0, 0], isGlowing = false } = face;

  turnParts(centre, { forward: -90 }, () => {
    startShape();
    addCylinder(centre.x, centre.y, LENS_RADIUS + 0.045, centre.z - 0.5, centre.z + 1.4, trim);
    startShape();
    addCylinder(centre.x, centre.y, LENS_RADIUS, centre.z + 1.4, centre.z + 2, lens, { isGlowing });
  });

  const glass = { ...centre, x: centre.x + 2 / TILE_LENGTH };

  if (eye === 'look') {
    addMark(glass, 3, 3, PUPIL, [pupil[0] - 1, pupil[1] - 1]);
    addMark(glass, 1, 1, '#ffffff', [pupil[0] - 1, pupil[1] - 1]);

    return;
  }

  EYE_PICTURES[eye].forEach((row, top) => {
    [...row].forEach((pixel, left) => {
      if (pixel === '#') {
        addMark(glass, 1, 1, PUPIL, [left - 2, top - 2]);
      }
    });
  });
}

/**
 * The head on its neck, and whatever is added on top of it, which moves along when the head tips. The point is the
 * middle of the top of the body. The function gets the crown of the head.
 */
export function addRobotHead(
  shapes: ShapeBuilder,
  { x, y, z }: Point3D,
  look: RobotLook,
  face: RobotFace,
  addOnTop?: (crown: Point3D) => void,
): void {
  const { startShape, addBox, addBall, addCylinder, addMark, turnParts } = shapes;
  const radii = ROBOT_HEAD_RADII;
  const neck = z + 1;
  const head = { x: x + 0.02, y, z: neck + radii.z - 0.5 };
  const rim = head.z - radii.z * 0.72;
  startShape();
  addCylinder(x, y, 0.09, z - 1, neck + 1, INVENTOR.steel);

  turnParts({ x, y, z: neck }, { sideways: face.tilt ?? 0, forward: face.bow ?? 0 }, () => {
    startShape();
    addBall(head, radii, look.paint, { minZ: Math.floor(rim) }, { squareness: 2.8, jaw: 4 });
    addCylinder(head.x, y, radii.x * 0.86, rim - 0.5, rim + 1, look.trim);

    // Slits at the back that let the warm air out
    const back = head.x - radii.x;
    startShape();
    addBox(back - 0.01, y - 0.13, head.z - 2.5, back + 0.05, y + 0.13, head.z + 2.5, shadeColour(look.paint, -0.2), {
      chamfer: 0.03,
    });

    for (const slit of [head.z - 1.2, head.z + 0.4, head.z + 2]) {
      addMark({ x: back - 0.01, y, z: slit }, 3, 1, SLIT);
    }

    addLens(shapes, { x: head.x + radii.x - 0.045, y, z: head.z + 0.3 }, look, face);
    addOnTop?.({ x: head.x - 0.05, y, z: head.z + radii.z - 0.8 });
  });
}

/** A neat antenna with a little lamp. The point is where it stands. */
export function addRobotAntenna(
  { startShape, addBall, addCylinder, addMark }: ShapeBuilder,
  { x, y, z }: Point3D,
  lamp: string,
  isGlowing = false,
): void {
  startShape();
  addCylinder(x, y, 0.07, z - 0.5, z + 1, INVENTOR.steel);
  addCylinder(x, y, 0.034, z + 1, z + 5.5, INVENTOR.steel);
  startShape();
  addBall({ x, y, z: z + 6.8 }, { x: 0.085, y: 0.085, z: 2 }, lamp);

  if (isGlowing) {
    addCylinder(x, y, 0.06, z + 5.8, z + 7.8, lamp, { isGlowing });
  }

  addMark({ x: x + 0.085, y, z: z + 7.4 }, 1, 1, '#ffffff', [-1, -1]);
}

/** A straight arm that ends in a pincer. It hangs from the shoulder, and the turn swings it from there. */
export function addRobotArm(
  { startShape, addBox, addBall, turnParts }: ShapeBuilder,
  shoulder: Point3D,
  turn: Turn,
  trim: string,
): void {
  const { x, y, z } = shoulder;
  const wrist = z - ARM_LENGTH;

  turnParts(shoulder, turn, () => {
    startShape();
    addBox(x - 0.03, y - 0.03, wrist, x + 0.03, y + 0.03, z, INVENTOR.steel);
    startShape();
    addBall({ x, y, z: wrist }, { x: 0.055, y: 0.055, z: 1.3 }, trim);

    for (const finger of [-1, 1]) {
      turnParts({ x, y, z: wrist }, { forward: finger * 32 }, () =>
        addBox(x - 0.025, y - 0.04, wrist - 3.4, x + 0.025, y + 0.04, wrist, trim),
      );
    }
  });

  startShape();
  addBall(shoulder, { x: 0.065, y: 0.065, z: 1.6 }, trim);
}
