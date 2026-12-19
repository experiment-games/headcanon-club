import { mixColours, shadeColour } from '../drawing/colour';
import { GROUNDS } from '../drawing/ground';
import { type BallForm, getBallWidth, type Sculptor } from '../drawing/solids';
import type { AnimalLook, Point3D, Vector } from '../types';
import type { AnimalStance } from './animals';

/** The shapes that turtles are made of. Those of furniture fit too. */
export type TurtleSculptor = Pick<Sculptor, 'addPrism' | 'addBall' | 'addMark' | 'turnParts'> & {
  startShape: () => void;
};

export interface Flipper {
  /** Where it comes out of the body, at its underside. */
  shoulder: Point3D;
  /** 1 for the side of +y, -1 for the other. */
  side: number;
  /** In tiles. */
  length: number;
  width: number;
  /** In pixels. */
  thickness: number;
  /** How far it is swept back, in degrees. At 0 it points straight to the side. */
  sweep: number;
  /** How far its tip is off the floor, in degrees. */
  lift: number;
  colour: string;
  /** Where it has darker spots: how far out and how far to the front, like the corners of the outline. */
  spots?: Vector[];
}

/**
 * The outline of a flipper that lies flat: how far out each corner is as a part of its length, and how far to the
 * front as a part of its width.
 */
const FLIPPER_OUTLINE: Vector[] = [
  [0, 0.3],
  [0.4, 0.5],
  [0.8, 0.36],
  [1, -0.05],
  [0.8, -0.42],
  [0.4, -0.5],
  [0, -0.3],
];

/** How much smaller the top of a flipper is than its underside, which rounds its edge. */
const FLIPPER_TOP = 0.7;

const WHITE = '#fffdf6';
const CHEEK = '#f7a8c4';
const FOAM = '#dff8fb';
const SEA = GROUNDS.sea.colour;

const SOFT: BallForm = { squareness: 2.4 };
const DOME: BallForm = { squareness: 2.2 };

/** Adds a flat flipper with a round tip. */
export function addFlipper({ startShape, addPrism, addMark, turnParts }: TurtleSculptor, flipper: Flipper): void {
  const { shoulder, side, length, width, thickness, sweep, lift, colour, spots = [] } = flipper;

  const toFloor = ([out, front]: Vector, size = 1): Vector => [
    shoulder.x + front * width * size,
    shoulder.y + side * (0.5 + (out - 0.5) * size) * length,
  ];
  const top = shoulder.z + thickness;
  startShape();
  turnParts(shoulder, { sideways: side * lift, twist: side * sweep }, () => {
    addPrism(
      FLIPPER_OUTLINE.map((corner) => toFloor(corner)),
      FLIPPER_OUTLINE.map((corner) => toFloor(corner, FLIPPER_TOP)),
      shoulder.z,
      top,
      colour,
    );

    for (const spot of spots) {
      const [x, y] = toFloor(spot);
      addMark({ x, y, z: top }, 2, 1, shadeColour(colour, -0.2));
    }
  });
}

/** Finds a point on the surface of a ball: at an angle around it in degrees, and at a height in pixels. */
export function getPointOnBall(centre: Point3D, radii: Point3D, form: BallForm, angle: number, z: number): Point3D {
  const radians = (angle * Math.PI) / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  const { squareness } = form;
  const reach = (Math.abs(cosine) ** squareness + Math.abs(sine) ** squareness) ** (-1 / squareness);
  const width = getBallWidth(form, (z - centre.z) / radii.z) * reach;

  return { x: centre.x + cosine * radii.x * width, y: centre.y + sine * radii.y * width, z };
}

/** How a young turtle holds itself. Of every pair, the first is on the side of -y. */
interface Posture {
  /** How far its front flippers are swept back, in degrees. */
  sweeps: Vector;
  /** How far the tips of its front flippers are off the floor, in degrees. */
  lifts: Vector;
  /** How far its hind flippers point to the back, in degrees. */
  hindSweeps: Vector;
  /** How much higher its head is than usual, in pixels. */
  headLift: number;
}

/** The middle of the shell of a young turtle. Its head sticks out as far at the front as its tail at the back. */
const BODY = { x: 0.42, y: 0.5 };
const SHELL_RADII: Point3D = { x: 0.26, y: 0.235, z: 5.6 };
const HEAD_RADII: Point3D = { x: 0.125, y: 0.13, z: 4.1 };

/** How high the widest part of the shell is above the floor, in pixels. */
const SHELL_HEIGHT = 3;

/** How far a turtle lies in the water when it swims, in pixels. */
const SWIMMING_DEPTH = 3;

const RESTING: Posture = { sweeps: [38, 38], lifts: [0, 0], hindSweeps: [62, 62], headLift: 0 };

/** It pulls itself along with one front flipper at a time, and pushes with the hind flipper across from it. */
const CRAWL: Posture[] = [
  { sweeps: [-22, 44], lifts: [0, 0], hindSweeps: [74, 50], headLift: 0 },
  { sweeps: [10, 10], lifts: [0, 22], hindSweeps: [62, 62], headLift: 1 },
  { sweeps: [44, -22], lifts: [0, 0], hindSweeps: [50, 74], headLift: 0 },
  { sweeps: [10, 10], lifts: [22, 0], hindSweeps: [62, 62], headLift: 1 },
];

/** It flaps both flippers when it is happy. */
const CHEER: Posture[] = [
  { sweeps: [-12, -12], lifts: [34, 34], hindSweeps: [62, 62], headLift: 1 },
  { sweeps: [24, 24], lifts: [4, 4], hindSweeps: [70, 70], headLift: 2 },
];

/** A stroke of both flippers, which lie just under the water. */
const STROKE: Posture[] = [
  { sweeps: [-18, -18], lifts: [0, 0], hindSweeps: [62, 62], headLift: 0 },
  { sweeps: [46, 46], lifts: [0, 0], hindSweeps: [62, 62], headLift: 1 },
];

function getPosture({ pose, frame }: AnimalStance): Posture {
  switch (pose) {
    case 'walk':
      return CRAWL[frame];
    case 'stand':
      return CHEER[frame];
    case 'swim':
      return STROKE[frame];
    default:
      return { ...RESTING, headLift: frame % 2 };
  }
}

/** Adds four flippers and a tail, for a young turtle on land. */
function addLimbs(sculptor: TurtleSculptor, skin: string, posture: Posture): void {
  const { startShape, addPrism } = sculptor;
  const { x, y } = BODY;

  for (const [i, side] of [-1, 1].entries()) {
    addFlipper(sculptor, {
      shoulder: { x: x + 0.13, y: y + side * 0.15, z: 0 },
      side,
      length: 0.3,
      width: 0.17,
      thickness: 1.8,
      sweep: posture.sweeps[i],
      lift: posture.lifts[i],
      colour: skin,
    });
    addFlipper(sculptor, {
      shoulder: { x: x - 0.15, y: y + side * 0.13, z: 0 },
      side,
      length: 0.2,
      width: 0.13,
      thickness: 1.6,
      sweep: posture.hindSweeps[i],
      lift: 0,
      colour: skin,
    });
  }

  const tail: Vector[] = [
    [x - 0.2, y - 0.045],
    [x - 0.2, y + 0.045],
    [x - 0.32, y],
  ];
  startShape();
  addPrism(tail, tail, 0.5, 2, skin);
}

/** Adds the front flippers of a young turtle that swims. They are under the water, so they have its colour. */
function addStrokingFlippers(sculptor: TurtleSculptor, skin: string, posture: Posture): void {
  for (const [i, side] of [-1, 1].entries()) {
    addFlipper(sculptor, {
      shoulder: { x: BODY.x + 0.13, y: BODY.y + side * 0.17, z: 0 },
      side,
      length: 0.3,
      width: 0.17,
      thickness: 0.6,
      sweep: posture.sweeps[i],
      lift: 0,
      colour: mixColours(skin, SEA, 0.45),
    });
  }
}

/** Adds a belly and a shell with a pale rim. A ring of seams goes around the plate on top, and seams go down from it. */
function addShell(
  { startShape, addBall, addMark }: TurtleSculptor,
  { light, collar: shell }: AnimalLook,
  floor: number,
): void {
  const centre = { ...BODY, z: floor + SHELL_HEIGHT };
  const seam = shadeColour(shell, -0.24);
  const pale = mixColours(shell, WHITE, 0.3);
  const swell = (amount: number): Point3D => ({
    x: SHELL_RADII.x * amount,
    y: SHELL_RADII.y * amount,
    z: SHELL_RADII.z * amount,
  });
  startShape();
  addBall({ ...centre, z: centre.z - 0.6 }, { x: 0.245, y: 0.22, z: 2.2 }, light, { minZ: 0 });
  startShape();
  addBall(centre, { x: 0.285, y: 0.258, z: 1.5 }, pale, { minZ: 0 });
  addBall(centre, SHELL_RADII, shell, { minZ: Math.max(0, centre.z) }, DOME);
  addBall(centre, swell(1.01), seam, { minZ: centre.z + 3, maxZ: centre.z + 4 }, DOME);
  addBall(centre, swell(1.02), pale, { minZ: centre.z + 4 }, DOME);

  for (let angle = 30; angle < 360; angle += 60) {
    addMark(getPointOnBall(centre, SHELL_RADII, DOME, angle, centre.z + 1.5), 1, 2, seam);
  }
}

/** Adds a large round head on a short neck, with shiny eyes, rosy cheeks and a little mouth. */
function addHead(
  { startShape, addBall, addMark }: TurtleSculptor,
  { fur: skin, eyes }: AnimalLook,
  floor: number,
  headLift: number,
  isBlinking: boolean,
): void {
  const { x, y } = BODY;
  const head = { x: x + 0.33, y, z: floor + 5.8 + headLift };
  startShape();
  addBall({ x: x + 0.22, y, z: floor + 4 + headLift / 2 }, { x: 0.1, y: 0.1, z: 2.8 }, skin, { minZ: 0 });
  addBall(head, HEAD_RADII, skin, { minZ: 0 }, SOFT);

  for (const side of [-1, 1]) {
    const eye = getPointOnBall(head, HEAD_RADII, SOFT, side * 50, head.z + 0.6);

    if (isBlinking) {
      addMark({ ...eye, z: eye.z - 1 }, 2, 1, eyes);
    } else {
      addMark(eye, 2, 3, eyes);
      addMark(eye, 1, 1, WHITE, [-1, -1]);
    }

    addMark(getPointOnBall(head, HEAD_RADII, SOFT, side * 64, head.z - 1.4), 2, 1, CHEEK);
  }

  addMark(getPointOnBall(head, HEAD_RADII, SOFT, 0, head.z - 1.8), 1, 1, shadeColour(skin, -0.45));
}

/** Adds the water that it pushes aside, which widens with every stroke. */
function addRipple({ startShape, addBall }: TurtleSculptor, frame: number): void {
  const reach = frame * 0.025;
  startShape();
  addBall({ x: BODY.x + 0.03, y: BODY.y, z: 0 }, { x: 0.33 + reach, y: 0.3 + reach, z: 1 }, FOAM, {
    minZ: 0,
    maxZ: 1,
  });
}

/** Builds a young turtle that looks towards +x. When it swims, only what is above the water is there. */
export function buildTurtle(sculptor: Sculptor, look: AnimalLook, stance: AnimalStance): void {
  const posture = getPosture(stance);
  const isSwimming = stance.pose === 'swim';
  const floor = isSwimming ? -SWIMMING_DEPTH : 0;

  if (isSwimming) {
    addRipple(sculptor, stance.frame);
    addStrokingFlippers(sculptor, look.fur, posture);
  } else {
    addLimbs(sculptor, look.fur, posture);
  }

  addShell(sculptor, look, floor);
  addHead(sculptor, look, floor, posture.headLift, stance.isBlinking);
}
