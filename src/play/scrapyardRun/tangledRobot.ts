import { TILE_LENGTH } from '../../config';
import { shadeColour } from '../../drawing/colour';
import type { BallForm, Sculptor } from '../../drawing/solids';
import type { Turn } from '../../drawing/turns';
import { addPole } from '../../furniture/beamShape';
import { INVENTOR, WAY_COLOURS } from '../../furniture/inventorShape';
import type { Point3D, Vector } from '../../types';
import { addLooseBolt, addTightBolt } from './bolts';
import { addPuff, addStar, addStarRing } from './effects';
import { addEyeMarks, type Eye } from './robotEyes';

// A robot of the scrapyard that got its wires crossed. It rides on one fat wheel, looks through one large lens, and
// has a few bolts that came loose. Once those are tight again, its wires are tidy and it is happy to follow.

export type TangledPose = 'roam' | 'windUp' | 'zoom' | 'dizzy' | 'jolt' | 'happy' | 'follow';

/** How many frames each pose takes before it repeats. */
export const TANGLED_FRAME_COUNTS: Record<TangledPose, number> = {
  // It weaves from side to side, while the lens looks around
  roam: 4,
  // It leans back and shakes while its wheel spins on the spot
  windUp: 2,
  zoom: 2,
  // It sways in a circle, and the swirl in its lens goes around once
  dizzy: 4,
  // A bolt is tightened: it squashes, springs up, and settles
  jolt: 3,
  // A jump: it crouches, leaps, spreads its arms and lands
  happy: 4,
  follow: 4,
};

export const MOST_LOOSE_BOLTS = 3;

/** Every combination is a sprite of its own. */
export interface TangledStance {
  pose: TangledPose;
  frame: number;
  /**
   * From 0 to MOST_LOOSE_BOLTS. Without loose bolts, its wires are tidy. In the pose jolt, the bolt that was tightened
   * is not counted any more, and twinkles.
   */
  looseBolts: number;
  isBlinking: boolean;
}

export type BodyForm = 'can' | 'box' | 'ball';

export interface TangledLook {
  body: BodyForm;
  paint: string;
  /** The rims, bands, fork and hands. */
  trim: string;
  lens: string;
}

/** How the robot holds itself in a frame. */
interface Posture {
  /** How the whole robot leans around where its wheel touches the floor. */
  lean: Turn;
  /** How high the whole robot is off the floor, in pixels. */
  hop: number;
  /** How far everything above the wheel sinks, in pixels. It gets wider when it sinks, and thinner when it rises. */
  squash: number;
  /** How far each arm swings to the front, in degrees. */
  arms: Vector;
  /** How far both arms are lifted to the sides, in degrees. At 180 they point straight up. */
  armLift: number;
  /** How far the head tips to its side, and how far it bows, in degrees. */
  headTilt: number;
  headBow: number;
  /** How far the wires or the antenna trail to the back and to the side, in degrees. */
  trail: Vector;
  /** How far the wheel has turned, in degrees. */
  wheelTurn: number;
  eye: Eye;
  /** Where the pupil is, in pixels from the middle of the lens. */
  pupil: Vector;
  /** Which spark of the wires is lit: 0, 1, or 2 for both. */
  spark: number;
  /** How far loose bolts are bent from where they stick out, in degrees. */
  boltWobble: number;
}

/** The sizes of a body, which depend on how far it is squashed. */
interface Frame {
  look: TangledLook;
  bottom: number;
  top: number;
  /** How much wider than at rest the body and head are, in tiles. */
  bulge: number;
}

const MIDDLE = { x: 0.5, y: 0.5 };
const TYRE = '#3b3a5a';
const DARK = '#2a2740';

const WHEEL_RADIUS = 0.3;
const WHEEL_WIDTH = 5;
const BODY_BOTTOM = 10;
const BODY_TOP = 18;
const HEAD_RADII: Point3D = { x: 0.35, y: 0.39, z: 6.2 };
const LENS_RADIUS = 0.2;
const ARM_LENGTH = 6;
const WIRE_RADIUS = 0.034;
const BOLT_LENGTH = 0.18;

/** How far the side of each body is from its middle, in tiles. */
const BODY_RADII: Record<BodyForm, number> = { can: 0.3, box: 0.28, ball: 0.33 };

const HEAD_FORMS: Record<BodyForm, BallForm> = {
  can: { squareness: 2.8, jaw: 4 },
  box: { squareness: 4.6 },
  ball: { squareness: 2.1 },
};

/** Where loose bolts stick out: around the body in degrees from the front, and how high on it from 0 to 1. */
const BOLT_SPOTS: Vector[] = [
  [58, 0.62],
  [182, 0.5],
  [296, 0.56],
];

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function getPosture({ pose, frame }: TangledStance): Posture {
  const still: Posture = {
    lean: {},
    hop: 0,
    squash: 0,
    arms: [0, 0],
    armLift: 14,
    headTilt: 0,
    headBow: 0,
    trail: [0, 0],
    wheelTurn: 0,
    eye: 'look',
    pupil: [0, 0],
    spark: frame % 2,
    boltWobble: 0,
  };

  switch (pose) {
    case 'roam':
      return {
        ...still,
        lean: { sideways: [-7, 0, 7, 0][frame], forward: [-2, 2, -2, 2][frame] },
        squash: [0, 1, 0, 1][frame],
        arms: [
          [28, -28],
          [8, -8],
          [-28, 28],
          [-8, 8],
        ][frame] as Vector,
        armLift: [30, 52, 30, 52][frame],
        // The head and the wires follow the body a frame later.
        headTilt: [6, 10, -6, -10][frame],
        trail: [
          [6, -8],
          [0, 14],
          [6, 8],
          [0, -14],
        ][frame] as Vector,
        wheelTurn: frame * 22.5,
        pupil: [
          [1, 0],
          [-1, -1],
          [0, 1],
          [1, -1],
        ][frame] as Vector,
      };
    case 'windUp':
      return {
        ...still,
        lean: { forward: 16, sideways: frame ? 3 : -3 },
        squash: frame ? 2 : 3,
        arms: [-58, -58],
        armLift: frame ? 30 : 22,
        headBow: -16,
        trail: [frame ? -14 : -4, frame ? 8 : -8],
        wheelTurn: frame * 45,
        eye: 'glow',
        spark: 2,
        boltWobble: frame ? 12 : -12,
      };
    case 'zoom':
      return {
        ...still,
        lean: { forward: -26 },
        squash: frame ? -1.5 : -1,
        arms: [-78, -78],
        armLift: frame ? 20 : 12,
        headBow: 18,
        trail: [frame ? 44 : 36, frame ? 5 : -5],
        wheelTurn: 22.5 + frame * 45,
        eye: 'squint',
        spark: 2,
      };
    case 'dizzy':
      return {
        ...still,
        lean: { forward: [5, -5, -5, 5][frame], sideways: [7, 7, -7, -7][frame] },
        squash: 1.5,
        arms: [
          [16, -10],
          [-10, -16],
          [-16, 10],
          [10, 16],
        ][frame] as Vector,
        armLift: 8,
        headTilt: [14, 16, -14, -16][frame],
        headBow: [-6, 6, 6, -6][frame],
        trail: [
          [-10, -50],
          [10, -56],
          [10, 50],
          [-10, 56],
        ][frame] as Vector,
        eye: 'swirl',
        boltWobble: frame % 2 ? 14 : -14,
      };
    case 'jolt':
      return {
        ...still,
        hop: [0, 2, 0][frame],
        squash: [4, -3, 1][frame],
        arms: [
          [-10, -10],
          [0, 0],
          [0, 0],
        ][frame] as Vector,
        armLift: [84, 150, 44][frame],
        headBow: [-12, 8, 0][frame],
        trail: [
          [26, 0],
          [-24, 0],
          [8, 0],
        ][frame] as Vector,
        eye: (['squint', 'wide', 'look'] as const)[frame],
        spark: 2,
      };
    case 'happy':
      return {
        ...still,
        hop: [0, 5, 8, 0][frame],
        squash: [3, -2.5, 0, 2.5][frame],
        armLift: [36, 150, 124, 72][frame],
        arms: [
          [-20, -20],
          [0, 0],
          [0, 0],
          [10, 10],
        ][frame] as Vector,
        headBow: [-10, 10, 4, -6][frame],
        trail: [
          [20, 0],
          [-22, 0],
          [0, 0],
          [24, 0],
        ][frame] as Vector,
        wheelTurn: frame * 22.5,
        eye: 'happy',
      };
    case 'follow':
      return {
        ...still,
        lean: { forward: -4, sideways: [-2, 0, 2, 0][frame] },
        squash: [0, 0.6, 0, 0.6][frame],
        arms: [
          [14, -14],
          [0, 0],
          [-14, 14],
          [0, 0],
        ][frame] as Vector,
        armLift: 16,
        headTilt: [0, 3, 0, -3][frame],
        trail: [
          [8, 0],
          [4, 8],
          [8, 0],
          [4, -8],
        ][frame] as Vector,
        wheelTurn: frame * 22.5,
      };
  }
}

/** Adds a disc that stands upright and faces the front, from a depth in pixels behind its middle to one before it. */
function addFacingDisc(
  { addCylinder, turnParts }: Sculptor,
  centre: Point3D,
  radius: number,
  [back, front]: Vector,
  colour: string,
  isGlowing = false,
): void {
  turnParts(centre, { forward: -90 }, () =>
    addCylinder(centre.x, centre.y, radius, centre.z + back, centre.z + front, colour, { isGlowing }),
  );
}

function addWheel(sculptor: Sculptor, trim: string, posture: Posture): void {
  const { startShape, addBox, addCylinder, addMark, turnParts } = sculptor;
  const centre = { x: MIDDLE.x, y: MIDDLE.y, z: posture.hop + WHEEL_RADIUS * TILE_LENGTH };
  const halfWidth = WHEEL_WIDTH / 2;
  const sideY = halfWidth / TILE_LENGTH;

  // Upright cylinders turned sideways, so that the wheel rolls towards +x.
  const addAcross = (radius: number, reach: number, colour: string) =>
    turnParts(centre, { sideways: 90 }, () =>
      addCylinder(centre.x, centre.y, radius, centre.z - reach, centre.z + reach, colour),
    );

  startShape();
  addAcross(WHEEL_RADIUS, halfWidth, TYRE);
  addAcross(WHEEL_RADIUS * 0.6, halfWidth + 0.3, shadeColour(TYRE, 0.22));

  // Studs on the tyre, which show it turning
  for (let i = 0; i < 4; i++) {
    const angle = toRadians(posture.wheelTurn + i * 90);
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

  // The fork that holds the wheel, from its axle up into the body
  startShape();

  for (const side of [-1, 1]) {
    const y = centre.y + side * (sideY + 0.035);
    addBox(
      centre.x - 0.04,
      y - 0.02,
      centre.z - 1,
      centre.x + 0.04,
      y + 0.02,
      posture.hop + BODY_BOTTOM + 1,
      INVENTOR.iron,
    );
  }
}

function addCanBody({ addCylinder }: Sculptor, { look, bottom, top, bulge }: Frame): void {
  const { x, y } = MIDDLE;
  const radius = BODY_RADII.can + bulge;
  const band = shadeColour(look.trim, -0.08);
  addCylinder(x, y, radius - 0.03, bottom, bottom + 1, band);
  addCylinder(x, y, radius, bottom + 1, top - 1, look.paint);
  addCylinder(x, y, radius + 0.02, bottom + 1, bottom + 2.5, band);
  addCylinder(x, y, radius, top - 1, top, look.paint, { taper: 0.05 });
}

function addBoxBody({ addBox }: Sculptor, { look, bottom, top, bulge }: Frame): void {
  const { x, y } = MIDDLE;
  const half = BODY_RADII.box + bulge;
  const band = shadeColour(look.trim, -0.08);
  addBox(x - half, y - half, bottom, x + half, y + half, top, look.paint, { chamfer: 0.07, bevel: 0.04 });
  addBox(x - half - 0.015, y - half - 0.015, bottom, x + half + 0.015, y + half + 0.015, bottom + 2, band, {
    chamfer: 0.075,
  });
}

function addBallBody({ addBall, addCylinder }: Sculptor, { look, bottom, top, bulge }: Frame): void {
  const { x, y } = MIDDLE;
  const radius = BODY_RADII.ball + bulge;
  const middle = (bottom + top) / 2;
  addBall(
    { x, y, z: middle },
    { x: radius, y: radius, z: (top - bottom) / 2 + 1 },
    look.paint,
    {},
    { squareness: 2.4 },
  );
  addCylinder(x, y, radius + 0.01, middle - 0.8, middle + 0.8, shadeColour(look.trim, -0.08));
}

const BODY_BUILDERS: Record<BodyForm, (sculptor: Sculptor, frame: Frame) => void> = {
  can: addCanBody,
  box: addBoxBody,
  ball: addBallBody,
};

/** A lamp on its chest that is on when everything is tight, and a hatch with slits on its back. */
function addBodyDetails(sculptor: Sculptor, frame: Frame, isTidy: boolean): void {
  const { startShape, addBox, addMark } = sculptor;
  const { look, bottom, top, bulge } = frame;
  const radius = BODY_RADII[look.body] + bulge;
  const middle = (bottom + top) / 2;
  const front = MIDDLE.x + radius - 0.01;
  startShape();
  addBox(front - 0.02, MIDDLE.y - 0.1, middle - 2, front + 0.03, MIDDLE.y + 0.1, middle + 2.5, INVENTOR.cream, {
    chamfer: 0.03,
  });
  addMark({ x: front + 0.03, y: MIDDLE.y, z: middle + 0.5 }, 2, 2, isTidy ? INVENTOR.teal : INVENTOR.red);
  addMark({ x: front + 0.03, y: MIDDLE.y, z: middle + 0.5 }, 1, 1, isTidy ? '#bff3e6' : '#ffc2b5', [-1, -1]);

  const back = MIDDLE.x - radius + 0.01;
  startShape();
  addBox(back - 0.03, MIDDLE.y - 0.11, middle - 2.5, back + 0.02, MIDDLE.y + 0.11, middle + 2.5, look.trim, {
    chamfer: 0.03,
  });
  addMark({ x: back - 0.03, y: MIDDLE.y, z: middle + 1 }, 3, 1, DARK);
  addMark({ x: back - 0.03, y: MIDDLE.y, z: middle - 1 }, 3, 1, DARK);
}

/** Where a spot on the side of the body is. */
function getBodyPoint({ look, bottom, top, bulge }: Frame, [degrees, height]: Vector): Point3D {
  const radius = BODY_RADII[look.body] + bulge - 0.02;
  const angle = toRadians(degrees);

  return {
    x: MIDDLE.x + Math.cos(angle) * radius,
    y: MIDDLE.y + Math.sin(angle) * radius,
    z: bottom + (top - bottom) * height,
  };
}

/** Bolts that stick out of the body, and their flat heads where they are tight. */
function addBolts(sculptor: Sculptor, frame: Frame, stance: TangledStance, wobble: number): void {
  BOLT_SPOTS.forEach((spot, i) => {
    const root = getBodyPoint(frame, spot);

    if (i >= stance.looseBolts) {
      addTightBolt(sculptor, root, spot[0], BOLT_LENGTH);

      return;
    }

    addLooseBolt(sculptor, root, {
      degrees: spot[0] + (i % 2 ? -24 : 24) + wobble,
      rise: 2.8 + (i % 2) + wobble / 8,
      length: BOLT_LENGTH,
    });
  });
}

/** A twinkle where a bolt was just tightened. */
function addTwinkle(sculptor: Sculptor, frame: Frame, { looseBolts, frame: step }: TangledStance): void {
  if (looseBolts >= MOST_LOOSE_BOLTS || step > 1) {
    return;
  }

  const [degrees, height] = BOLT_SPOTS[looseBolts];
  const spot = getBodyPoint({ ...frame, bulge: frame.bulge + 0.12 }, [degrees, height]);
  addStar(sculptor, spot, step ? 2 : 4, '#ffffff');
}

function addArms(sculptor: Sculptor, frame: Frame, posture: Posture): void {
  const { startShape, addBox, addBall, turnParts } = sculptor;
  const { x, y } = MIDDLE;
  const reach = BODY_RADII[frame.look.body] + frame.bulge + 0.02;

  for (const [i, side] of [-1, 1].entries()) {
    const shoulder = { x, y: y + side * reach, z: frame.top - 3 };
    const wrist = shoulder.z - ARM_LENGTH;

    turnParts(shoulder, { forward: posture.arms[i], sideways: side * posture.armLift }, () => {
      startShape();
      addBox(x - 0.03, shoulder.y - 0.03, wrist, x + 0.03, shoulder.y + 0.03, shoulder.z, INVENTOR.steel);

      // Two fingers like a pincer
      startShape();
      addBall({ x, y: shoulder.y, z: wrist }, { x: 0.055, y: 0.055, z: 1.3 }, frame.look.trim);

      for (const finger of [-1, 1]) {
        turnParts({ x, y: shoulder.y, z: wrist }, { forward: finger * 32 }, () =>
          addBox(x - 0.025, shoulder.y - 0.04, wrist - 3.4, x + 0.025, shoulder.y + 0.04, wrist, frame.look.trim),
        );
      }
    });

    startShape();
    addBall(shoulder, { x: 0.065, y: 0.065, z: 1.6 }, frame.look.trim);
  }
}

function addLens(sculptor: Sculptor, look: TangledLook, posture: Posture, head: Point3D, stance: TangledStance) {
  const centre = { x: head.x + HEAD_RADII.x - 0.045, y: head.y, z: head.z + 0.3 };
  const isGlowing = posture.eye === 'glow';
  sculptor.startShape();
  addFacingDisc(sculptor, centre, LENS_RADIUS + 0.045, [-0.5, 1.4], look.trim);
  sculptor.startShape();
  addFacingDisc(sculptor, centre, LENS_RADIUS, [1.4, 2], isGlowing ? INVENTOR.lampOn : look.lens, isGlowing);
  addEyeMarks(
    sculptor,
    { ...centre, x: centre.x + 2 / TILE_LENGTH },
    { eye: posture.eye, pupil: posture.pupil, frame: stance.frame, isBlinking: stance.isBlinking },
  );
}

/** Two wires out of the top of the head that cross each other, with a spark at their ends. */
function addTangledWires(sculptor: Sculptor, root: Point3D, spark: number): void {
  const { startShape, addBall } = sculptor;

  WAY_COLOURS.forEach((colour, i) => {
    const side = i ? 1 : -1;
    const reach = i ? 0.9 : 1;
    const path: Point3D[] = [
      { x: root.x, y: root.y + side * 0.11, z: root.z },
      { x: root.x - 0.05, y: root.y + side * 0.34 * reach, z: root.z + 4.5 * reach },
      { x: root.x + side * 0.05, y: root.y - side * 0.1, z: root.z + 6.5 * reach },
      { x: root.x - 0.04, y: root.y - side * 0.38 * reach, z: root.z + 4 + 5 * reach },
    ];
    startShape();
    path.slice(1).forEach((point, j) => addPole(sculptor, [path[j], point], WIRE_RADIUS, colour));
    path.slice(1, -1).forEach((point) => addBall(point, { x: WIRE_RADIUS, y: WIRE_RADIUS, z: 0.6 }, colour));

    const isLit = spark === 2 || spark === i;
    const tip = path.at(-1)!;
    startShape();
    addBall(tip, { x: 0.075, y: 0.075, z: 1.7 }, isLit ? INVENTOR.lampOn : shadeColour(colour, 0.35));
  });
}

/** One neat antenna with a lamp, for a robot that is tidy again. */
function addAntenna(sculptor: Sculptor, root: Point3D, lens: string): void {
  const { startShape, addBall, addCylinder } = sculptor;
  startShape();
  addCylinder(root.x, root.y, 0.07, root.z - 0.5, root.z + 1, INVENTOR.steel);
  addCylinder(root.x, root.y, WIRE_RADIUS, root.z + 1, root.z + 5.5, INVENTOR.steel);
  startShape();
  addBall({ ...root, z: root.z + 6.8 }, { x: 0.085, y: 0.085, z: 2 }, lens);
  sculptor.addMark({ x: root.x + 0.085, y: root.y, z: root.z + 7.4 }, 1, 1, '#ffffff', [-1, -1]);
}

/** What the sides and the back of a head have, which differs for every body. */
function addHeadDetails(sculptor: Sculptor, look: TangledLook, head: Point3D, radii: Point3D): void {
  const { startShape, addBox, addBall, addMark } = sculptor;

  if (look.body !== 'can') {
    // Ears: bolts on a box, and round caps on a ball
    for (const side of [-1, 1]) {
      const ear = { x: head.x - 0.02, y: head.y + side * radii.y, z: head.z };
      startShape();

      if (look.body === 'box') {
        addBox(ear.x - 0.06, ear.y - 0.05, ear.z - 1.8, ear.x + 0.06, ear.y + 0.05, ear.z + 1.8, look.trim, {
          chamfer: 0.02,
        });
      } else {
        addBall(ear, { x: 0.09, y: 0.06, z: 2.2 }, look.trim);
      }
    }
  }

  // Slits at the back that let the warm air out
  const back = head.x - radii.x;
  startShape();
  addBox(
    back - 0.01,
    head.y - 0.13,
    head.z - 2.5,
    back + 0.05,
    head.y + 0.13,
    head.z + 2.5,
    shadeColour(look.paint, -0.2),
    {
      chamfer: 0.03,
    },
  );

  for (const z of [head.z - 1.2, head.z + 0.4, head.z + 2]) {
    addMark({ x: back - 0.01, y: head.y, z }, 3, 1, DARK);
  }
}

function addHead(sculptor: Sculptor, frame: Frame, stance: TangledStance, posture: Posture): void {
  const { startShape, addBall, addCylinder, turnParts } = sculptor;
  const { look, top, bulge } = frame;
  const { x, y } = MIDDLE;
  const radii = { x: HEAD_RADII.x + bulge, y: HEAD_RADII.y + bulge, z: HEAD_RADII.z - posture.squash * 0.25 };
  const neck = top + 1;
  const head = { x: x + 0.02, y, z: neck + radii.z - 0.5 };
  startShape();
  addCylinder(x, y, 0.09, top - 1, neck + 1, INVENTOR.steel);

  turnParts({ x, y, z: neck }, { sideways: posture.headTilt, forward: posture.headBow }, () => {
    startShape();
    addBall(head, radii, look.paint, { minZ: Math.floor(head.z - radii.z * 0.72) }, HEAD_FORMS[look.body]);
    addCylinder(x + 0.02, y, radii.x * 0.86, head.z - radii.z * 0.72 - 0.5, head.z - radii.z * 0.72 + 1, look.trim);
    addHeadDetails(sculptor, look, head, radii);
    addLens(sculptor, look, posture, head, stance);

    const crown = { x: head.x - 0.05, y, z: head.z + radii.z - 0.8 };

    turnParts(crown, { forward: posture.trail[0], sideways: posture.trail[1] }, () => {
      if (stance.looseBolts > 0) {
        addTangledWires(sculptor, crown, posture.spark);
      } else {
        addAntenna(sculptor, crown, look.lens);
      }
    });
  });
}

/** Dust that the wheel throws up behind the robot. */
function addWheelDust(sculptor: Sculptor, { pose, frame }: TangledStance): void {
  const puffs: Point3D[] =
    pose === 'windUp'
      ? [
          { x: -0.36 - frame * 0.08, y: 0.1, z: 2 + frame },
          { x: -0.5 - frame * 0.06, y: -0.12, z: 2.5 - frame },
        ]
      : [
          { x: -0.5 - frame * 0.12, y: 0.06, z: 2 },
          { x: -0.78 - frame * 0.1, y: -0.08, z: 3 + frame },
        ];

  puffs.forEach((puff, i) =>
    addPuff(sculptor, { x: MIDDLE.x + puff.x, y: MIDDLE.y + puff.y, z: puff.z }, 2.6 - i * 0.6 - frame * 0.3),
  );
}

/** Builds a robot with crossed wires that looks towards +x. */
export function buildTangledRobot(sculptor: Sculptor, look: TangledLook, stance: TangledStance): void {
  const posture = getPosture(stance);
  const frame: Frame = {
    look,
    bottom: posture.hop + BODY_BOTTOM,
    top: posture.hop + BODY_TOP - posture.squash,
    bulge: posture.squash * 0.009,
  };

  if (stance.pose === 'windUp' || stance.pose === 'zoom') {
    addWheelDust(sculptor, stance);
  }

  sculptor.turnParts({ ...MIDDLE, z: posture.hop }, posture.lean, () => {
    addWheel(sculptor, look.trim, posture);
    sculptor.startShape();
    BODY_BUILDERS[look.body](sculptor, frame);
    addBodyDetails(sculptor, frame, stance.looseBolts === 0);
    addBolts(sculptor, frame, stance, posture.boltWobble);
    addArms(sculptor, frame, posture);
    addHead(sculptor, frame, stance, posture);

    if (stance.pose === 'jolt') {
      addTwinkle(sculptor, frame, stance);
    }
  });

  const above = { ...MIDDLE, z: posture.hop + BODY_TOP + HEAD_RADII.z * 2 + 9 };

  if (stance.pose === 'dizzy') {
    addStarRing(sculptor, above, 0.44, stance.frame);
  }

  if (stance.pose === 'happy' && (stance.frame === 1 || stance.frame === 2)) {
    for (const side of [-1, 1]) {
      const sparkle = { x: MIDDLE.x - 0.1, y: MIDDLE.y + side * 0.62, z: above.z - 21 + stance.frame * 6 };
      addStar(sculptor, sparkle, stance.frame === 1 ? 3 : 2);
    }
  }
}
