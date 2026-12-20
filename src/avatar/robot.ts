import { shadeColour } from '../drawing/colour';
import type { BallForm, Sculptor } from '../drawing/solids';
import type { AnimalLook, Vector } from '../types';
import type { AnimalStance } from './animals';

// A little robot on two tracks, with a screen for a face. It is a young cousin of Dusty.

const MIDDLE = { x: 0.46, y: 0.5 };
const DARK = '#2a2740';
const WHEEL = '#8d96b3';
const CHEEK = '#f7a8c4';

const SOFT: BallForm = { squareness: 3.6 };

/** How the robot holds itself. */
interface Posture {
  /** How much higher the head is than at rest, in pixels. */
  headLift: number;
  /** How far each arm swings to the front, in degrees. */
  arms: Vector;
  /** How far both arms are lifted to the sides, in degrees. At 180 they point straight up. */
  lift: number;
  /** How far the antenna leans to the side, in degrees. */
  antenna: number;
  /** How far the tracks have turned, in pixels. */
  trackStep: number;
}

function getPosture({ pose, frame }: AnimalStance): Posture {
  const side = frame % 2 ? 1 : -1;

  switch (pose) {
    case 'stand':
      return { headLift: 1.5, arms: [0, 0], lift: 132 + side * 8, antenna: side * 26, trackStep: 0 };
    case 'walk':
      return { headLift: frame % 2, arms: [20 * side, -20 * side], lift: 0, antenna: side * 12, trackStep: frame };
    default:
      return { headLift: frame % 2 ? 0.6 : 0, arms: [0, 0], lift: 0, antenna: side * 6, trackStep: 0 };
  }
}

function addTracks({ startShape, addBox, addMark }: Sculptor, trackStep: number): void {
  const { x, y } = MIDDLE;

  for (const side of [-1, 1]) {
    const middle = y + side * 0.17;
    startShape();
    addBox(x - 0.2, middle - 0.065, 0, x + 0.2, middle + 0.065, 5, DARK, { chamfer: 0.03, bevel: 0.04 });

    for (const offset of [-0.12, 0, 0.12]) {
      addMark({ x: x + offset, y: middle + 0.065, z: 2.5 }, 2, 2, WHEEL);
    }

    addMark({ x: x + 0.2, y: middle, z: 1.5 + (trackStep % 3) }, 3, 1, WHEEL);
  }
}

function addBody({ startShape, addBox, addMark }: Sculptor, { fur: paint, light, eyes, collar }: AnimalLook): void {
  const { x, y } = MIDDLE;
  startShape();
  addBox(x - 0.17, y - 0.17, 4, x + 0.17, y + 0.17, 12, paint, { chamfer: 0.06, bevel: 0.04 });
  startShape();
  addBox(x + 0.17, y - 0.1, 5.5, x + 0.19, y + 0.1, 10.5, light);
  addMark({ x: x + 0.19, y: y - 0.05, z: 8.5 }, 1, 1, eyes);
  addMark({ x: x + 0.19, y: y + 0.03, z: 8.5 }, 2, 1, shadeColour(light, -0.4));

  // The key in its back that winds it up
  startShape();
  addBox(x - 0.24, y - 0.025, 7.4, x - 0.17, y + 0.025, 9, WHEEL);
  startShape();
  addBox(x - 0.29, y - 0.1, 5.6, x - 0.24, y + 0.1, 10.8, collar, { chamfer: 0.02 });
  addMark({ x: x - 0.29, y: y - 0.05, z: 8.2 }, 1, 2, shadeColour(collar, -0.35));
  addMark({ x: x - 0.29, y: y + 0.05, z: 8.2 }, 1, 2, shadeColour(collar, -0.35));
}

function addArms({ startShape, addBox, addBall, turnParts }: Sculptor, colour: string, { arms, lift }: Posture): void {
  const { x, y } = MIDDLE;

  for (const [i, side] of [-1, 1].entries()) {
    const shoulder = { x, y: y + side * 0.2, z: 10 };

    turnParts(shoulder, { forward: arms[i], sideways: side * (12 + lift) }, () => {
      startShape();
      addBox(x - 0.035, shoulder.y - 0.035, 4.5, x + 0.035, shoulder.y + 0.035, 10, WHEEL);
      addBall({ ...shoulder, z: 4 }, { x: 0.06, y: 0.06, z: 1.6 }, colour);
    });
  }
}

/** Adds a head with a dark screen, on which its eyes light up. */
function addHead(
  { startShape, addBox, addBall, addCylinder, addMark, turnParts }: Sculptor,
  { fur: paint, light, eyes, collar }: AnimalLook,
  { headLift, antenna }: Posture,
  isBlinking: boolean,
): void {
  const { x, y } = MIDDLE;
  const bottom = 13 + headLift;
  const centre = { x: x + 0.02, y, z: bottom + 5.4 };
  startShape();
  addCylinder(x, y, 0.07, 11, bottom + 1, WHEEL);
  startShape();
  addBall(centre, { x: 0.25, y: 0.28, z: 5.8 }, paint, {}, SOFT);

  // Ears like bolts
  for (const side of [-1, 1]) {
    startShape();
    addBox(
      x - 0.05,
      Math.min(y + side * 0.26, y + side * 0.33),
      centre.z - 1.6,
      x + 0.07,
      Math.max(y + side * 0.26, y + side * 0.33),
      centre.z + 1.8,
      light,
    );
  }

  // A hatch at the back, with slits that let the warm air out
  const back = centre.x - 0.25;
  startShape();
  addBox(back - 0.015, y - 0.15, bottom + 2.6, back + 0.03, y + 0.15, bottom + 8.6, shadeColour(paint, -0.16), {
    bevel: 0.02,
  });

  for (const z of [bottom + 4, bottom + 5.6, bottom + 7.2]) {
    addMark({ x: back - 0.015, y, z }, 4, 1, DARK);
  }

  const front = centre.x + 0.24;
  startShape();
  addBox(front - 0.03, y - 0.2, bottom + 2, front + 0.02, y + 0.2, bottom + 9, DARK, { bevel: 0.02 });

  for (const side of [-1, 1]) {
    const eye = { x: front + 0.02, y: y + side * 0.09, z: bottom + 6.2 };
    addMark(isBlinking ? { ...eye, z: eye.z - 0.8 } : eye, 2, isBlinking ? 1 : 3, eyes);
    addMark({ ...eye, y: y + side * 0.16, z: bottom + 3.6 }, 1, 1, CHEEK);
  }

  addMark({ x: front + 0.02, y, z: bottom + 3.4 }, 2, 1, eyes);

  turnParts({ x, y, z: bottom + 10 }, { sideways: antenna }, () => {
    startShape();
    addBox(x - 0.02, y - 0.02, bottom + 10, x + 0.02, y + 0.02, bottom + 15, WHEEL);
    startShape();
    addBall({ x, y, z: bottom + 16.4 }, { x: 0.075, y: 0.075, z: 1.9 }, collar);
  });
}

/** Builds a little robot that looks towards +x. */
export function buildRobot(sculptor: Sculptor, look: AnimalLook, stance: AnimalStance): void {
  const posture = getPosture(stance);
  addTracks(sculptor, posture.trackStep);
  addBody(sculptor, look);
  addArms(sculptor, look.collar, posture);
  addHead(sculptor, look, posture, stance.isBlinking);
}
